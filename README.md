# 🦋 Butterhive

> Watch servers vote, crash, and still agree. Learn the **Raft consensus algorithm** by breaking it.

**Live demo:** https://butterhive.vercel.app/ · **Developed by Antara**

Butterhive is a two-page, zero-dependency web app. The landing page leads to an interactive playground that simulates a 5-node Raft cluster, with a six-step guided tour that teaches by doing before you run your own experiments.

## Features
- Guided tour: write data, crash the leader, partition the network, enable chaos
- Raft leader election with randomized timeouts, terms and the up-to-date-log voting rule
- Log replication with heartbeats, consistency checks and conflict repair
- Majority commit, with a replicated key-value state machine shown per node
- Fault injection: node crashes, network partitions, 0-50% packet loss, chaos mode
- Live safety checker: one leader per term, committed logs agree
- Animated messages, event log, metrics, speed control, keyboard shortcuts

## Project structure
```
index.html   landing page
app.html     interactive playground and tour
style.css    shared theme
raft.js      Raft engine and renderer
favicon.svg  logo
vercel.json  clean URLs for Vercel
```

## Run locally
Open `index.html` in a browser, or run `npx serve` in this folder.

## Deploy
1. Push this folder to a new GitHub repo named `butterhive`.
2. In Vercel choose **Add New → Project**, import the repo, set the framework preset to **Other**, leave the build command empty and deploy.

## How it works
Each node is a Follower, Candidate or Leader driven by a discrete-event simulator with simulated time. `RequestVote` and `AppendEntries` messages have random latency and are dropped on partitions or packet loss. A leader commits an entry once a majority has replicated it and it belongs to the leader's current term (section 5.4.2 of the paper).

## Reference
Ongaro and Ousterhout, *In Search of an Understandable Consensus Algorithm* (USENIX ATC 2014).

## License
MIT. Made by Antara.
