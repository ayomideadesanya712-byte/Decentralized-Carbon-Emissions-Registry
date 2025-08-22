# 🌍 Decentralized Carbon Emissions Registry

Welcome to a transparent, blockchain-based solution for tracking corporate carbon emissions! Built on the Stacks blockchain using Clarity, this project ensures immutable emissions data, automated compliance via smart contracts, and tokenized incentives for sustainable practices.

## ✨ Features

🔍 **Immutable Emissions Registry**: Corporations register emissions data with verifiable timestamps.  
📊 **Automated Compliance**: Smart contracts enforce emissions caps and issue fines automatically.  
💸 **Tokenized Incentives**: Earn carbon credits for staying below caps, tradeable on a decentralized market.  
🌐 **Public Transparency**: Anyone can verify emissions data and compliance status.  
🔒 **Data Integrity**: Prevents falsified reports through cryptographic hashing and oracle integration.  
⚖️ **Dispute Resolution**: Decentralized governance for handling data disputes.

## 🛠 How It Works

### For Corporations
1. **Register Emissions**: Submit emissions data (e.g., CO2e tons) with a SHA-256 hash via the `emissions-registry` contract.
2. **Compliance Check**: The `compliance-enforcer` contract compares emissions against predefined caps, triggering fines or rewards.
3. **Earn/Trade Credits**: Receive tokenized carbon credits (`carbon-token`) for low emissions, tradeable on the `credit-marketplace`.
4. **Audit Trail**: All actions are logged immutably in the `audit-log` for transparency.

### For Regulators & Public
1. **Verify Data**: Use `data-verifier` to check emissions reports against hashes and IoT sensor oracles.
2. **Monitor Compliance**: Query `compliance-enforcer` for cap adherence and fine history.
3. **Resolve Disputes**: Submit disputes via the `dispute-resolution` DAO, where stakeholders vote on data validity.

### Smart Contracts
1. **emissions-registry.clar**: Stores emissions data, timestamps, and hashes for corporations.
2. **compliance-enforcer.clar**: Checks emissions against caps, triggers fines or rewards.
3. **carbon-token.clar**: Manages tokenized carbon credits (SIP-010 compliant).
4. **credit-marketplace.clar**: Facilitates peer-to-peer trading of carbon credits.
5. **data-verifier.clar**: Validates emissions data using oracle inputs and hashes.
6. **audit-log.clar**: Logs all actions (registrations, fines, trades) for transparency.
7. **dispute-resolution.clar**: DAO for voting on disputed emissions data.
8. **oracle-integrator.clar**: Integrates IoT sensor data for real-time emissions verification.

## 🚀 Getting Started

### Prerequisites
- [Stacks CLI](https://docs.stacks.co/stacks-101/stacks-cli)
- [Clarinet](https://github.com/hirosystems/clarinet) for local development
- Node.js for front-end integration
- Wallet (e.g., Hiro Wallet) for Stacks testnet

### Installation
1. Clone the repo:
   ```bash
   git clone https://github.com/your-repo/carbon-emissions-registry.git
   ```
2. Navigate to the project:
   ```bash
   cd carbon-emissions-registry
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Deploy contracts using Clarinet:
   ```bash
   clarinet deploy
   ```

### Usage
1. **Register Emissions**:
   - Generate a SHA-256 hash of your emissions report.
   - Call `register-emissions` in `emissions-registry` with hash, emissions data, and company ID.
2. **Check Compliance**:
   - Query `compliance-enforcer` to verify if emissions are below caps.
   - Fines are auto-deducted via `carbon-token` if caps are exceeded.
3. **Trade Credits**:
   - Use `credit-marketplace` to list or buy carbon credits.
4. **Verify Data**:
   - Call `data-verifier` with a report hash to confirm authenticity.
5. **Dispute Data**:
   - Submit disputes via `dispute-resolution`, where token holders vote.

## 📜 Smart Contract Details

### emissions-registry.clar
- **Function**: `(register-emissions (company-id principal) (emissions uint) (report-hash (buff 32)))`
  - Stores emissions data and hash, emits timestamp.
- **Function**: `(get-emissions (company-id principal))`
  - Retrieves emissions history.

### compliance-enforcer.clar
- **Function**: `(check-compliance (company-id principal) (emissions uint))`
  - Compares emissions to caps, triggers fines or rewards.
- **Function**: `(set-cap (company-id principal) (cap uint))`
  - Admin function to update emissions caps.

### carbon-token.clar
- **Function**: `(mint-tokens (recipient principal) (amount uint))`
  - Issues carbon credits for compliance.
- **Function**: `(transfer-tokens (sender principal) (recipient principal) (amount uint))`
  - SIP-010 compliant token transfer.

### credit-marketplace.clar
- **Function**: `(list-credits (seller principal) (amount uint) (price uint))`
  - Lists credits for sale.
- **Function**: `(buy-credits (buyer principal) (listing-id uint))`
  - Executes purchase with token transfer.

### data-verifier.clar
- **Function**: `(verify-report (company-id principal) (report-hash (buff 32)))`
  - Validates emissions data against oracle and hash.
- **Function**: `(get-verification-status (report-hash (buff 32)))`
  - Returns verification status.

### audit-log.clar
- **Function**: `(log-action (action-type (string-ascii 50)) (actor principal))`
  - Logs all contract interactions.
- **Function**: `(get-audit-trail (company-id principal))`
  - Retrieves action history.

### dispute-resolution.clar
- **Function**: `(submit-dispute (report-hash (buff 32)) (reason (string-ascii 200)))`
  - Initiates dispute process.
- **Function**: `(vote-dispute (dispute-id uint) (vote bool))`
  - Token holders vote on dispute outcome.

### oracle-integrator.clar
- **Function**: `(submit-oracle-data (report-hash (buff 32)) (emissions uint))`
  - Feeds IoT sensor data for verification.
- **Function**: `(get-oracle-data (report-hash (buff 32)))`
  - Retrieves oracle inputs.

## 🧪 Testing
Run tests with Clarinet:
```bash
clarinet test
```
Simulate emissions reporting, compliance checks, and trading in the Clarinet console.

## 🌟 Why This Matters
- **Transparency**: Publicly verifiable emissions data builds trust.
- **Automation**: Smart contracts reduce regulatory overhead.
- **Incentives**: Tokenized rewards drive sustainable behavior.
- **Global Impact**: Scales to cross-border emissions tracking.

## 📌 Roadmap
- Integrate with real IoT sensor networks for live data.
- Add multi-signature admin controls for cap updates.
- Develop front-end dApp for user-friendly interaction.

## 🤝 Contributing
Pull requests are welcome! Fork the repo and submit changes to enhance contracts or add features.
