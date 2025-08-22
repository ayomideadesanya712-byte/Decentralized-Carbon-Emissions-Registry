;; carbon-token.clar
;; SIP-010 compliant fungible token for carbon credits
;; Manages minting, transferring, burning of carbon credits with metadata
;; Includes admin controls, pausability, multiple minters, and mint records

;; Traits
(define-trait admin-trait
  (
    (pause-contract () (response bool uint))
    (unpause-contract () (response bool uint))
    (add-minter (principal) (response bool uint))
    (remove-minter (principal) (response bool uint))
    (set-admin (principal) (response bool uint))
  )
)

;; Constants
(define-constant ERR-UNAUTHORIZED u100)
(define-constant ERR-PAUSED u101)
(define-constant ERR-INVALID-AMOUNT u102)
(define-constant ERR-INVALID-RECIPIENT u103)
(define-constant ERR-INVALID-MINTER u104)
(define-constant ERR-ALREADY-REGISTERED u105)
(define-constant ERR-METADATA-TOO-LONG u106)
(define-constant ERR-INVALID-TOKEN-ID u107)
(define-constant ERR-TRANSFER-FAILED u108)
(define-constant ERR-BURN-FAILED u109)
(define-constant MAX-METADATA-LEN u500)
(define-constant MAX-BATCH-SIZE u10)

;; Data Variables
(define-data-var token-name (string-ascii 32) "CarbonCredit")
(define-data-var token-symbol (string-ascii 10) "CC")
(define-data-var token-decimals uint u0)
(define-data-var total-supply uint u0)
(define-data-var contract-paused bool false)
(define-data-var contract-admin principal tx-sender)
(define-data-var mint-counter uint u0)

;; Data Maps
(define-map balances
  { account: principal }
  { balance: uint }
)
(define-map minters
  { minter: principal }
  { active: bool }
)
(define-map mint-records
  { token-id: uint }
  {
    amount: uint,
    recipient: principal,
    metadata: (string-utf8 500),
    timestamp: uint,
    minter: principal
  }
)

;; Events for Auditability
(define-private (emit-mint-event (token-id uint) (amount uint) (recipient principal) (metadata (string-utf8 500)))
  (print
    {
      event: "mint",
      token-id: token-id,
      amount: amount,
      recipient: recipient,
      metadata: metadata,
      timestamp: block-height
    }
  )
)

(define-private (emit-transfer-event (amount uint) (sender principal) (recipient principal))
  (print
    {
      event: "transfer",
      amount: amount,
      sender: sender,
      recipient: recipient,
      timestamp: block-height
    }
  )
)

(define-private (emit-burn-event (amount uint) (account principal))
  (print
    {
      event: "burn",
      amount: amount,
      account: account,
      timestamp: block-height
    }
  )
)

;; Private Functions
(define-private (is-admin (caller principal))
  (is-eq caller (var-get contract-admin))
)

(define-private (is-minter (caller principal))
  (default-to false (get active (map-get? minters { minter: caller })))
)

(define-private (update-balance (account principal) (amount uint) (increase bool))
  (let
    (
      (current-balance (default-to u0 (get balance (map-get? balances { account: account }))))
    )
    (if increase
      (map-set balances { account: account } { balance: (+ current-balance amount) })
      (if (>= current-balance amount)
        (map-set balances { account: account } { balance: (- current-balance amount) })
        false
      )
    )
  )
)

(define-private (record-mint (amount uint) (recipient principal) (metadata (string-utf8 500)) (minter principal))
  (let
    (
      (token-id (+ (var-get mint-counter) u1))
    )
    (map-set mint-records
      { token-id: token-id }
      {
        amount: amount,
        recipient: recipient,
        metadata: metadata,
        timestamp: block-height,
        minter: minter
      }
    )
    (var-set mint-counter token-id)
    (emit-mint-event token-id amount recipient metadata)
    token-id
  )
)

;; Read-Only Functions (SIP-010)
(define-read-only (get-name)
  (ok (var-get token-name))
)

(define-read-only (get-symbol)
  (ok (var-get token-symbol))
)

(define-read-only (get-decimals)
  (ok (var-get token-decimals))
)

(define-read-only (get-total-supply)
  (ok (var-get total-supply))
)

(define-read-only (get-balance (account principal))
  (ok (default-to u0 (get balance (map-get? balances { account: account }))))
)

(define-read-only (get-token-uri)
  (ok (some u"https://carbon-registry.example.com/token-metadata"))
)

;; Additional Read-Only Functions
(define-read-only (get-mint-record (token-id uint))
  (ok (map-get? mint-records { token-id: token-id }))
)

(define-read-only (get-is-minter (account principal))
  (ok (default-to false (get active (map-get? minters { minter: account }))))
)

(define-read-only (get-is-paused)
  (ok (var-get contract-paused))
)

(define-read-only (get-admin)
  (ok (var-get contract-admin))
)

(define-read-only (get-mint-count)
  (ok (var-get mint-counter))
)

(define-read-only (get-multiple-balances (accounts (list 20 principal)))
  (ok (map get-balance accounts))
)

(define-read-only (get-multiple-mint-records (token-ids (list 20 uint)))
  (ok (map get-mint-record token-ids))
)

;; Public Functions
(define-public (set-admin (new-admin principal))
  (begin
    (asserts! (is-admin tx-sender) (err ERR-UNAUTHORIZED))
    (var-set contract-admin new-admin)
    (ok true)
  )
)

(define-public (pause-contract)
  (begin
    (asserts! (is-admin tx-sender) (err ERR-UNAUTHORIZED))
    (var-set contract-paused true)
    (ok true)
  )
)

(define-public (unpause-contract)
  (begin
    (asserts! (is-admin tx-sender) (err ERR-UNAUTHORIZED))
    (var-set contract-paused false)
    (ok true)
  )
)

(define-public (add-minter (minter principal))
  (begin
    (asserts! (is-admin tx-sender) (err ERR-UNAUTHORIZED))
    (asserts! (is-none (map-get? minters { minter: minter })) (err ERR-ALREADY-REGISTERED))
    (map-set minters { minter: minter } { active: true })
    (ok true)
  )
)

(define-public (remove-minter (minter principal))
  (begin
    (asserts! (is-admin tx-sender) (err ERR-UNAUTHORIZED))
    (map-set minters { minter: minter } { active: false })
    (ok true)
  )
)

(define-public (mint (amount uint) (recipient principal) (metadata (string-utf8 500)))
  (begin
    (asserts! (not (var-get contract-paused)) (err ERR-PAUSED))
    (asserts! (is-minter tx-sender) (err ERR-INVALID-MINTER))
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (asserts! (not (is-eq recipient (as-contract tx-sender))) (err ERR-INVALID-RECIPIENT))
    (asserts! (<= (len metadata) MAX-METADATA-LEN) (err ERR-METADATA-TOO-LONG))
    (asserts! (update-balance recipient amount true) (err ERR-INVALID-AMOUNT))
    (var-set total-supply (+ (var-get total-supply) amount))
    (record-mint amount recipient metadata tx-sender)
    (ok true)
  )
)

(define-public (transfer (amount uint) (sender principal) (recipient principal) (memo (optional (buff 34))))
  (begin
    (asserts! (not (var-get contract-paused)) (err ERR-PAUSED))
    (asserts! (is-eq tx-sender sender) (err ERR-UNAUTHORIZED))
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (asserts! (not (is-eq recipient (as-contract tx-sender))) (err ERR-INVALID-RECIPIENT))
    (asserts! (update-balance sender amount false) (err ERR-INVALID-AMOUNT))
    (asserts! (update-balance recipient amount true) (err ERR-INVALID-AMOUNT))
    (emit-transfer-event amount sender recipient)
    (ok true)
  )
)

(define-public (burn (amount uint))
  (begin
    (asserts! (not (var-get contract-paused)) (err ERR-PAUSED))
    (asserts! (> amount u0) (err ERR-INVALID-AMOUNT))
    (asserts! (update-balance tx-sender amount false) (err ERR-INVALID-AMOUNT))
    (var-set total-supply (- (var-get total-supply) amount))
    (emit-burn-event amount tx-sender)
    (ok true)
  )
)

(define-public (batch-mint (recipients (list 10 { recipient: principal, amount: uint, metadata: (string-utf8 500) })))
  (begin
    (asserts! (not (var-get contract-paused)) (err ERR-PAUSED))
    (asserts! (is-minter tx-sender) (err ERR-INVALID-MINTER))
    (asserts! (<= (len recipients) MAX-BATCH-SIZE) (err ERR-INVALID-AMOUNT))
    (fold batch-mint-iter recipients (ok u0))
  )
)

(define-private (batch-mint-iter
  (entry { recipient: principal, amount: uint, metadata: (string-utf8 500) })
  (previous (response uint uint))
)
  (match previous
    total-minted
    (begin
      (asserts! (> (get amount entry) u0) (err ERR-INVALID-AMOUNT))
      (asserts! (<= (len (get metadata entry)) MAX-METADATA-LEN) (err ERR-METADATA-TOO-LONG))
      (asserts! (not (is-eq (get recipient entry) (as-contract tx-sender))) (err ERR-INVALID-RECIPIENT))
      (asserts! (update-balance (get recipient entry) (get amount entry) true) (err ERR-INVALID-AMOUNT))
      (var-set total-supply (+ (var-get total-supply) (get amount entry)))
      (record-mint (get amount entry) (get recipient entry) (get metadata entry) tx-sender)
      (ok (+ total-minted (get amount entry)))
    )
    error
    (err error)
  )
)