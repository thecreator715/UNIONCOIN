# UNION reward worker

Cloudflare Worker `union-rewards` (KV `CLAIMS`, secret `REWARD_SEED`). POST /claim {network, hash, account} verifies a validated OfferCreate and pays 1% of the UNION moved from the reward wallet. The seed lives only as a Worker secret.
