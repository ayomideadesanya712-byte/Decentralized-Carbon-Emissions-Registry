// carbon-token-test.ts
import { describe, expect, it, vi, beforeEach } from "vitest";

// Interfaces for type safety
interface ClarityResponse<T> {
  ok: boolean;
  value: T | number; // number for error codes
}

interface MintRecord {
  amount: number;
  recipient: string;
  metadata: string;
  timestamp: number;
  minter: string;
}

interface ContractState {
  balances: Map<string, number>;
  minters: Map<string, boolean>;
  mintRecords: Map<number, MintRecord>;
  totalSupply: number;
  paused: boolean;
  admin: string;
  mintCounter: number;
  tokenName: string;
  tokenSymbol: string;
  tokenDecimals: number;
}

// Mock contract implementation
class CarbonTokenMock {
  private state: ContractState = {
    balances: new Map(),
    minters: new Map(),
    mintRecords: new Map(),
    totalSupply: 0,
    paused: false,
    admin: "deployer",
    mintCounter: 0,
    tokenName: "CarbonCredit",
    tokenSymbol: "CC",
    tokenDecimals: 0,
  };

  private MAX_METADATA_LEN = 500;
  private ERR_UNAUTHORIZED = 100;
  private ERR_PAUSED = 101;
  private ERR_INVALID_AMOUNT = 102;
  private ERR_INVALID_RECIPIENT = 103;
  private ERR_INVALID_MINTER = 104;
  private ERR_ALREADY_REGISTERED = 105;
  private ERR_METADATA_TOO_LONG = 106;

  constructor() {
    this.state.minters.set("deployer", true);
  }

  getName(): ClarityResponse<string> {
    return { ok: true, value: this.state.tokenName };
  }

  getSymbol(): ClarityResponse<string> {
    return { ok: true, value: this.state.tokenSymbol };
  }

  getDecimals(): ClarityResponse<number> {
    return { ok: true, value: this.state.tokenDecimals };
  }

  getTotalSupply(): ClarityResponse<number> {
    return { ok: true, value: this.state.totalSupply };
  }

  getBalance(account: string): ClarityResponse<number> {
    return { ok: true, value: this.state.balances.get(account) ?? 0 };
  }

  getMintRecord(tokenId: number): ClarityResponse<MintRecord | null> {
    return { ok: true, value: this.state.mintRecords.get(tokenId) ?? null };
  }

  getIsMinter(account: string): ClarityResponse<boolean> {
    return { ok: true, value: this.state.minters.get(account) ?? false };
  }

  getIsPaused(): ClarityResponse<boolean> {
    return { ok: true, value: this.state.paused };
  }

  getAdmin(): ClarityResponse<string> {
    return { ok: true, value: this.state.admin };
  }

  getMintCount(): ClarityResponse<number> {
    return { ok: true, value: this.state.mintCounter };
  }

  setAdmin(caller: string, newAdmin: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.admin = newAdmin;
    return { ok: true, value: true };
  }

  pauseContract(caller: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.paused = true;
    return { ok: true, value: true };
  }

  unpauseContract(caller: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.paused = false;
    return { ok: true, value: true };
  }

  addMinter(caller: string, minter: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    if (this.state.minters.has(minter)) {
      return { ok: false, value: this.ERR_ALREADY_REGISTERED };
    }
    this.state.minters.set(minter, true);
    return { ok: true, value: true };
  }

  removeMinter(caller: string, minter: string): ClarityResponse<boolean> {
    if (caller !== this.state.admin) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    this.state.minters.set(minter, false);
    return { ok: true, value: true };
  }

  mint(caller: string, amount: number, recipient: string, metadata: string): ClarityResponse<boolean> {
    if (this.state.paused) {
      return { ok: false, value: this.ERR_PAUSED };
    }
    if (!this.state.minters.get(caller)) {
      return { ok: false, value: this.ERR_INVALID_MINTER };
    }
    if (amount <= 0) {
      return { ok: false, value: this.ERR_INVALID_AMOUNT };
    }
    if (recipient === "deployer") { // Assuming contract principal is deployer for invalid check
      return { ok: false, value: this.ERR_INVALID_RECIPIENT };
    }
    if (metadata.length > this.MAX_METADATA_LEN) {
      return { ok: false, value: this.ERR_METADATA_TOO_LONG };
    }
    const currentBalance = this.state.balances.get(recipient) ?? 0;
    this.state.balances.set(recipient, currentBalance + amount);
    this.state.totalSupply += amount;
    const tokenId = this.state.mintCounter + 1;
    this.state.mintRecords.set(tokenId, {
      amount,
      recipient,
      metadata,
      timestamp: Date.now(),
      minter: caller,
    });
    this.state.mintCounter = tokenId;
    return { ok: true, value: true };
  }

  transfer(caller: string, amount: number, sender: string, recipient: string): ClarityResponse<boolean> {
    if (this.state.paused) {
      return { ok: false, value: this.ERR_PAUSED };
    }
    if (amount <= 0) {
      return { ok: false, value: this.ERR_INVALID_AMOUNT };
    }
    if (recipient === "deployer") {
      return { ok: false, value: this.ERR_INVALID_RECIPIENT };
    }
    if (caller !== sender) {
      return { ok: false, value: this.ERR_UNAUTHORIZED };
    }
    const senderBalance = this.state.balances.get(sender) ?? 0;
    if (senderBalance < amount) {
      return { ok: false, value: this.ERR_INVALID_AMOUNT };
    }
    this.state.balances.set(sender, senderBalance - amount);
    const recipientBalance = this.state.balances.get(recipient) ?? 0;
    this.state.balances.set(recipient, recipientBalance + amount);
    return { ok: true, value: true };
  }

  burn(caller: string, amount: number): ClarityResponse<boolean> {
    if (this.state.paused) {
      return { ok: false, value: this.ERR_PAUSED };
    }
    if (amount <= 0) {
      return { ok: false, value: this.ERR_INVALID_AMOUNT };
    }
    const senderBalance = this.state.balances.get(caller) ?? 0;
    if (senderBalance < amount) {
      return { ok: false, value: this.ERR_INVALID_AMOUNT };
    }
    this.state.balances.set(caller, senderBalance - amount);
    this.state.totalSupply -= amount;
    return { ok: true, value: true };
  }

  batchMint(caller: string, recipients: Array<{recipient: string, amount: number, metadata: string}>): ClarityResponse<number> {
    if (this.state.paused) {
      return { ok: false, value: this.ERR_PAUSED };
    }
    if (!this.state.minters.get(caller)) {
      return { ok: false, value: this.ERR_INVALID_MINTER };
    }
    let totalMinted = 0;
    for (const entry of recipients) {
      if (entry.amount <= 0) {
        return { ok: false, value: this.ERR_INVALID_AMOUNT };
      }
      if (entry.metadata.length > this.MAX_METADATA_LEN) {
        return { ok: false, value: this.ERR_METADATA_TOO_LONG };
      }
      const currentBalance = this.state.balances.get(entry.recipient) ?? 0;
      this.state.balances.set(entry.recipient, currentBalance + entry.amount);
      this.state.totalSupply += entry.amount;
      const tokenId = this.state.mintCounter + 1;
      this.state.mintRecords.set(tokenId, {
        amount: entry.amount,
        recipient: entry.recipient,
        metadata: entry.metadata,
        timestamp: Date.now(),
        minter: caller,
      });
      this.state.mintCounter = tokenId;
      totalMinted += entry.amount;
    }
    return { ok: true, value: totalMinted };
  }

  getMultipleBalances(accounts: string[]): ClarityResponse<number[]> {
    return { ok: true, value: accounts.map(acc => this.state.balances.get(acc) ?? 0) };
  }

  getMultipleMintRecords(tokenIds: number[]): ClarityResponse<(MintRecord | null)[]> {
    return { ok: true, value: tokenIds.map(id => this.state.mintRecords.get(id) ?? null) };
  }
}

// Test setup
const accounts = {
  deployer: "deployer",
  minter: "wallet_1",
  user1: "wallet_2",
  user2: "wallet_3",
  user3: "wallet_4",
};

describe("CarbonToken Contract", () => {
  let contract: CarbonTokenMock;

  beforeEach(() => {
    contract = new CarbonTokenMock();
    vi.resetAllMocks();
  });

  it("should initialize with correct token metadata", () => {
    expect(contract.getName()).toEqual({ ok: true, value: "CarbonCredit" });
    expect(contract.getSymbol()).toEqual({ ok: true, value: "CC" });
    expect(contract.getDecimals()).toEqual({ ok: true, value: 0 });
    expect(contract.getTotalSupply()).toEqual({ ok: true, value: 0 });
    expect(contract.getAdmin()).toEqual({ ok: true, value: "deployer" });
    expect(contract.getIsPaused()).toEqual({ ok: true, value: false });
  });

  it("should allow admin to set new admin", () => {
    const setAdmin = contract.setAdmin(accounts.deployer, accounts.user1);
    expect(setAdmin).toEqual({ ok: true, value: true });
    expect(contract.getAdmin()).toEqual({ ok: true, value: accounts.user1 });
  });

  it("should prevent non-admin from setting admin", () => {
    const setAdmin = contract.setAdmin(accounts.user1, accounts.user2);
    expect(setAdmin).toEqual({ ok: false, value: 100 });
  });

  it("should allow admin to add minter", () => {
    const addMinter = contract.addMinter(accounts.deployer, accounts.minter);
    expect(addMinter).toEqual({ ok: true, value: true });
    expect(contract.getIsMinter(accounts.minter)).toEqual({ ok: true, value: true });
  });

  it("should prevent adding existing minter", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const addAgain = contract.addMinter(accounts.deployer, accounts.minter);
    expect(addAgain).toEqual({ ok: false, value: 105 });
  });

  it("should allow admin to remove minter", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const removeMinter = contract.removeMinter(accounts.deployer, accounts.minter);
    expect(removeMinter).toEqual({ ok: true, value: true });
    expect(contract.getIsMinter(accounts.minter)).toEqual({ ok: true, value: false });
  });

  it("should allow minter to mint tokens with metadata", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    
    const mintResult = contract.mint(
      accounts.minter,
      1000,
      accounts.user1,
      "Carbon credits from forest project"
    );
    expect(mintResult).toEqual({ ok: true, value: true });
    expect(contract.getBalance(accounts.user1)).toEqual({ ok: true, value: 1000 });
    expect(contract.getTotalSupply()).toEqual({ ok: true, value: 1000 });
    expect(contract.getMintCount()).toEqual({ ok: true, value: 1 });

    const mintRecord = contract.getMintRecord(1);
    expect(mintRecord).toEqual({
      ok: true,
      value: expect.objectContaining({
        amount: 1000,
        recipient: accounts.user1,
        metadata: "Carbon credits from forest project",
        minter: accounts.minter,
      }),
    });
  });

  it("should prevent minting with invalid amount", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const mintResult = contract.mint(accounts.minter, 0, accounts.user1, "Invalid");
    expect(mintResult).toEqual({ ok: false, value: 102 });
  });

  it("should prevent minting with long metadata", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    const longMetadata = "a".repeat(501);
    const mintResult = contract.mint(accounts.minter, 1000, accounts.user1, longMetadata);
    expect(mintResult).toEqual({ ok: false, value: 106 });
  });

  it("should prevent non-minter from minting", () => {
    const mintResult = contract.mint(accounts.user1, 1000, accounts.user2, "Unauthorized");
    expect(mintResult).toEqual({ ok: false, value: 104 });
  });

  it("should allow token transfer", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 1000, accounts.user1, "Initial mint");

    const transferResult = contract.transfer(
      accounts.user1,
      400,
      accounts.user1,
      accounts.user2
    );
    expect(transferResult).toEqual({ ok: true, value: true });
    expect(contract.getBalance(accounts.user1)).toEqual({ ok: true, value: 600 });
    expect(contract.getBalance(accounts.user2)).toEqual({ ok: true, value: 400 });
    expect(contract.getTotalSupply()).toEqual({ ok: true, value: 1000 });
  });

  it("should prevent transfer without authorization", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 1000, accounts.user1, "Initial");

    const transferResult = contract.transfer(
      accounts.user2,
      400,
      accounts.user1,
      accounts.user2
    );
    expect(transferResult).toEqual({ ok: false, value: 100 });
  });

  it("should prevent transfer of insufficient balance", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 100, accounts.user1, "Small mint");

    const transferResult = contract.transfer(
      accounts.user1,
      200,
      accounts.user1,
      accounts.user2
    );
    expect(transferResult).toEqual({ ok: false, value: 102 });
  });

  it("should allow burning tokens", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 1000, accounts.user1, "Mint to burn");

    const burnResult = contract.burn(accounts.user1, 300);
    expect(burnResult).toEqual({ ok: true, value: true });
    expect(contract.getBalance(accounts.user1)).toEqual({ ok: true, value: 700 });
    expect(contract.getTotalSupply()).toEqual({ ok: true, value: 700 });
  });

  it("should prevent burning more than balance", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 100, accounts.user1, "Small mint");

    const burnResult = contract.burn(accounts.user1, 200);
    expect(burnResult).toEqual({ ok: false, value: 102 });
  });

  it("should pause and unpause contract operations", () => {
    const pauseResult = contract.pauseContract(accounts.deployer);
    expect(pauseResult).toEqual({ ok: true, value: true });
    expect(contract.getIsPaused()).toEqual({ ok: true, value: true });

    const mintDuringPause = contract.mint(
      accounts.deployer,
      1000,
      accounts.user1,
      "Paused mint attempt"
    );
    expect(mintDuringPause).toEqual({ ok: false, value: 101 });

    const transferDuringPause = contract.transfer(
      accounts.user1,
      100,
      accounts.user1,
      accounts.user2
    );
    expect(transferDuringPause).toEqual({ ok: false, value: 101 });

    const burnDuringPause = contract.burn(accounts.user1, 100);
    expect(burnDuringPause).toEqual({ ok: false, value: 101 });

    const unpauseResult = contract.unpauseContract(accounts.deployer);
    expect(unpauseResult).toEqual({ ok: true, value: true });
    expect(contract.getIsPaused()).toEqual({ ok: true, value: false });
  });

  it("should prevent non-admin from pausing", () => {
    const pauseResult = contract.pauseContract(accounts.user1);
    expect(pauseResult).toEqual({ ok: false, value: 100 });
  });

  it("should allow batch minting", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    
    const batchResult = contract.batchMint(accounts.minter, [
      { recipient: accounts.user1, amount: 500, metadata: "Batch1" },
      { recipient: accounts.user2, amount: 300, metadata: "Batch2" },
      { recipient: accounts.user3, amount: 200, metadata: "Batch3" },
    ]);
    expect(batchResult).toEqual({ ok: true, value: 1000 });
    expect(contract.getBalance(accounts.user1)).toEqual({ ok: true, value: 500 });
    expect(contract.getBalance(accounts.user2)).toEqual({ ok: true, value: 300 });
    expect(contract.getBalance(accounts.user3)).toEqual({ ok: true, value: 200 });
    expect(contract.getTotalSupply()).toEqual({ ok: true, value: 1000 });
    expect(contract.getMintCount()).toEqual({ ok: true, value: 3 });

    const record1 = contract.getMintRecord(1);
    expect(record1.value?.recipient).toBe(accounts.user1);
    const record2 = contract.getMintRecord(2);
    expect(record2.value?.recipient).toBe(accounts.user2);
    const record3 = contract.getMintRecord(3);
    expect(record3.value?.recipient).toBe(accounts.user3);
  });

  it("should get multiple balances", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 100, accounts.user1, "Mint1");
    contract.mint(accounts.minter, 200, accounts.user2, "Mint2");

    const balances = contract.getMultipleBalances([accounts.user1, accounts.user2, accounts.user3]);
    expect(balances).toEqual({ ok: true, value: [100, 200, 0] });
  });

  it("should get multiple mint records", () => {
    contract.addMinter(accounts.deployer, accounts.minter);
    contract.mint(accounts.minter, 100, accounts.user1, "Record1");
    contract.mint(accounts.minter, 200, accounts.user2, "Record2");

    const records = contract.getMultipleMintRecords([1, 2, 3]);
    expect(records).toEqual({
      ok: true,
      value: [
        expect.objectContaining({ amount: 100, metadata: "Record1" }),
        expect.objectContaining({ amount: 200, metadata: "Record2" }),
        null,
      ],
    });
  });
});