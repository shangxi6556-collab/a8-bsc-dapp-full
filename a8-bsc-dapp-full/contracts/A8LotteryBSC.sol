// contracts/A8LotteryBSC.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import "@chainlink/contracts/src/v0.8/VRFConsumerBaseV2.sol";
import "@chainlink/contracts/src/v0.8/interfaces/VRFCoordinatorV2Interface.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable2Step.sol";

contract A8LotteryBSC is VRFConsumerBaseV2, Ownable2Step {
    using SafeERC20 for IERC20;

    IERC20 public immutable MEME;
    VRFCoordinatorV2Interface public immutable COORDINATOR;

    uint64 public immutable subscriptionId;
    bytes32 public constant keyHash = 0x114f3da0a1f4c0e6d6465d8671b1f1d5c18d08a3465c0c6a719c3ac0f4c0c7c;
    uint32 public callbackGasLimit = 300000;
    uint16 public requestConfirmations = 3;

    uint256 public constant TICKET_PRICE = 1000 * 1e18;
    uint256 public constant ROUND_DURATION = 6 hours;

    address public devWallet;
    uint256 public currentRound = 1;

    struct Round {
        uint256 startTime;
        uint256 endTime;
        uint256 totalTickets;
        uint256 prizePool;
        address winner;
        uint256 randomWord;
        bool settled;
    }

    mapping(uint256 => Round) public rounds;
    mapping(uint256 => address[]) public tickets;

    event Bought(address indexed buyer, uint256 round, uint256 amount);
    event DrawTriggered(uint256 round, uint256 requestId);
    event RoundSettled(uint256 round, address winner, uint256 prize);
    event NewRound(uint256 round, uint256 startTime);

    constructor(
        address _meme,
        uint64 _subId,
        address _devWallet
    ) VRFConsumerBaseV2(0x271682DEB8C4E0901D1a1550aD2e64D568E69909b) {
        MEME = IERC20(_meme);
        COORDINATOR = VRFCoordinatorV2Interface(0x271682DEB8C4E0901D1a1550aD2e64D568E69909b);
        subscriptionId = _subId;
        devWallet = _devWallet;
        _startNewRound();
    }

    function buyTickets(uint256 amount) external {
        require(amount > 0, "0");
        require(block.timestamp < rounds[currentRound].endTime, "ended");

        MEME.safeTransferFrom(msg.sender, address(this), amount * TICKET_PRICE);

        Round storage r = rounds[currentRound];
        for (uint256 i = 0; i < amount; ) {
            tickets[currentRound].push(msg.sender);
            unchecked { ++i; }
        }

        r.totalTickets += amount;
        r.prizePool += amount * TICKET_PRICE;

        emit Bought(msg.sender, currentRound, amount);
    }

    function triggerDraw() external {
        Round storage r = rounds[currentRound];
        require(block.timestamp >= r.endTime, "early");
        require(r.randomWord == 0, "drawn");

        uint256 id = COORDINATOR.requestRandomWords(
            keyHash, subscriptionId, requestConfirmations, callbackGasLimit, 1
        );
        emit DrawTriggered(currentRound, id);
    }

    function fulfillRandomWords(uint256, uint256[] memory rws) internal override {
        Round storage r = rounds[currentRound];
        address winner = tickets[currentRound][rws[0] % r.totalTickets];

        uint256 pool = r.prizePool;
        uint256 dev = pool * 5 / 100;
        uint256 prize = pool * 50 / 100;
        uint256 rollover = pool - dev - prize;

        if (dev > 0) MEME.safeTransfer(devWallet, dev);
        if (prize > 0) MEME.safeTransfer(winner, prize);

        r.winner = winner;
        r.randomWord = rws[0];
        r.settled = true;

        emit RoundSettled(currentRound, winner, prize);

        currentRound++;
        _startNewRound();
        rounds[currentRound].prizePool = rollover;
    }

    function _startNewRound() internal {
        uint256 start = block.timestamp;
        rounds[currentRound] = Round(start, start + ROUND_DURATION, 0, rounds[currentRound].prizePool, address(0), 0, false);
        emit NewRound(currentRound, start);
    }

    // View & Owner functions 同上文，已精简
    function setDevWallet(address a) external onlyOwner { devWallet = a; }
    function emergency(IERC20 t) external onlyOwner { t.safeTransfer(owner(), t.balanceOf(address(this))); }
}