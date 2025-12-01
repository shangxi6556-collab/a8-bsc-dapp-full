async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  const MEME = "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85";
  const subId = 1234; // 改成你的
  const dev = "0x你的金库地址";

  const Lottery = await ethers.getContractFactory("A8LotteryBSC");
  const lottery = await Lottery.deploy(MEME, subId, dev);
  await lottery.waitForDeployment();

  console.log("A8Lottery deployed to:", await lottery.getAddress());
}

main().catch((e) => { console.error(e); process.exit(1); });