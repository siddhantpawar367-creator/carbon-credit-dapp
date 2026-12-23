import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("CarbonCredit", function () {
  let carbon: any;
  let admin: any, projectOwner: any, buyer: any, stranger: any;

  // Runs before every test: deploys a fresh contract
  beforeEach(async function () {
    [admin, projectOwner, buyer, stranger] = await ethers.getSigners();
    carbon = await ethers.deployContract("CarbonCredit");
  });

  // Helper: mint a standard batch of 500 tonnes to projectOwner
  async function mintBatch() {
    await carbon.mint(
      projectOwner.address,
      "solar-farm-pune-01",
      "Renewable Energy",
      "Maharashtra, India",
      2026,
      500
    );
  }

  describe("Minting", function () {
    it("gives the deployer the issuer role", async function () {
      const role = await carbon.ISSUER_ROLE();
      expect(await carbon.hasRole(role, admin.address)).to.equal(true);
    });

    it("lets an issuer mint and stores the batch details", async function () {
      await mintBatch();
      expect(await carbon.balanceOf(projectOwner.address, 1)).to.equal(500n);

      const batch = await carbon.batches(1);
      expect(batch.projectId).to.equal("solar-farm-pune-01");
      expect(batch.vintageYear).to.equal(2026n);
      expect(batch.verifier).to.equal(admin.address);
    });

    it("emits CreditIssued when minting", async function () {
      await expect(
        carbon.mint(projectOwner.address, "p1", "Wind", "Kerala", 2025, 100)
      )
        .to.emit(carbon, "CreditIssued")
        .withArgs(1n, projectOwner.address, 100n);
    });

    it("blocks non-issuers from minting", async function () {
      await expect(
        carbon.connect(stranger).mint(stranger.address, "p1", "Wind", "Kerala", 2025, 100)
      ).to.be.revertedWithCustomError(carbon, "AccessControlUnauthorizedAccount");
    });

    it("rejects minting zero credits", async function () {
      await expect(
        carbon.mint(projectOwner.address, "p1", "Wind", "Kerala", 2025, 0)
      ).to.be.revertedWith("Amount must be greater than 0");
    });
  });

  describe("Transfers", function () {
    it("lets an owner transfer credits to a buyer", async function () {
      await mintBatch();
      await carbon
        .connect(projectOwner)
        .safeTransferFrom(projectOwner.address, buyer.address, 1, 200, "0x");

      expect(await carbon.balanceOf(projectOwner.address, 1)).to.equal(300n);
      expect(await carbon.balanceOf(buyer.address, 1)).to.equal(200n);
    });
  });

  describe("Retirement", function () {
    it("burns credits and updates retirement records", async function () {
      await mintBatch();
      await carbon.connect(projectOwner).retire(1, 100, "Offsetting Q1 2026 emissions");

      expect(await carbon.balanceOf(projectOwner.address, 1)).to.equal(400n);
      expect(await carbon.totalRetired(1)).to.equal(100n);
      expect(await carbon.retiredBy(projectOwner.address, 1)).to.equal(100n);
    });

    it("emits a CreditRetired certificate event", async function () {
      await mintBatch();
      await expect(carbon.connect(projectOwner).retire(1, 50, "Test reason")).to.emit(
        carbon,
        "CreditRetired"
      );
    });

    it("cannot retire more than you own", async function () {
      await mintBatch();
      await expect(
        carbon.connect(buyer).retire(1, 10, "I own nothing")
      ).to.be.revertedWithCustomError(carbon, "ERC1155InsufficientBalance");
    });

    it("cannot retire a batch that does not exist", async function () {
      await expect(carbon.retire(99, 1, "No such batch")).to.be.revertedWith(
        "Batch does not exist"
      );
    });

    it("retired credits can never be transferred again", async function () {
      await mintBatch();
      await carbon.connect(projectOwner).retire(1, 500, "Retire everything");

      await expect(
        carbon
          .connect(projectOwner)
          .safeTransferFrom(projectOwner.address, buyer.address, 1, 1, "0x")
      ).to.be.revertedWithCustomError(carbon, "ERC1155InsufficientBalance");
    });
  });
});