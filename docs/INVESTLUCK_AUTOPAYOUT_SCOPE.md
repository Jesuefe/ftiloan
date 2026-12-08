# InvestLuck auto-payout scope (not built yet)

Goal: when an admin approves a withdrawal, the money reaches the investor's bank account without a manual transfer.

## Design (Paystack Transfers)
1. Investor saves bank details; the app calls Paystack "resolve account" and shows the returned account name. Only accounts whose name matches the verified identity name are allowed.
2. Admin approves a withdrawal. An edge function creates a Paystack transfer recipient, then starts a transfer (reference = withdrawal id, amount in kobo).
3. Paystack calls the webhook (`transfer.success`, `transfer.failed`, `transfer.reversed`). The function verifies the signature, re-checks the transfer with the Paystack verify API, then marks the withdrawal paid (or failed and releases the hold).
4. Ledger: debit on success only; failed or reversed transfers leave the wallet untouched.

## Needed from the business
- Paystack account approved for Transfers (business verification).
- Transfers balance funded, and an OTP policy: either turn off transfer OTP or approve from the dashboard.
- Daily and per-transaction limits, and who may approve (suggest two admins above a threshold).

## Controls
- Payout only to a bank account in the investor's own name, per the agreement.
- Idempotent transfer reference, full audit trail, alert when a transfer fails.
