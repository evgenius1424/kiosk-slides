---------------------------- MODULE History ----------------------------
\* Undo history lives in one localStorage key shared by every open tab
\* (components/workspace/use-versions.ts, lib/history.ts). Each tab keeps its
\* own copy in memory. A checkpoint, Undo, Redo or delete rewrites one
\* presentation's history in a single event handler. Each value is the newest
\* version kept for a presentation, 0 meaning no history.

EXTENDS Integers

CONSTANTS Tabs, Ids, MaxOps, Fixed

VARIABLES store, mem, seen, heard, ops, last

vars == <<store, mem, seen, heard, ops, last>>

History == [Ids -> Nat]

Init ==
  /\ store = [i \in Ids |-> 0]
  /\ mem = [t \in Tabs |-> [i \in Ids |-> 0]]
  /\ seen = [t \in Tabs |-> [i \in Ids |-> 0]]
  /\ heard = [t \in Tabs |-> FALSE]
  /\ ops = 0
  /\ last = [i \in Ids |-> 0]

\* saveHistory: before the fix the tab wrote its whole copy; now it reads the
\* stored history and replaces only the presentation it changed. The tab
\* marks only that presentation as seen, so the storage event still brings in
\* what other tabs wrote for the rest.
Write(t, i, value) ==
  /\ LET own == [mem[t] EXCEPT ![i] = value]
         written == IF Fixed THEN [store EXCEPT ![i] = value] ELSE own
     IN /\ store' = written
        /\ mem' = [mem EXCEPT ![t] = own]
        /\ seen' = [seen EXCEPT ![t][i] = written[i]]
  /\ heard' = [u \in Tabs |-> IF u = t THEN heard[u] ELSE TRUE]
  /\ last' = [last EXCEPT ![i] = value]

\* A checkpoint before a change, Undo, or Redo.
Change(t, i) ==
  /\ ops < MaxOps
  /\ ops' = ops + 1
  /\ Write(t, i, ops + 1)

\* Deleting a presentation forgets its history.
Forget(t, i) ==
  /\ ops < MaxOps
  /\ mem[t][i] # 0
  /\ ops' = ops + 1
  /\ Write(t, i, 0)

\* The storage event: take the presentations whose stored history changed
\* since this tab last read or wrote it.
Hear(t) ==
  /\ heard[t]
  /\ heard' = [heard EXCEPT ![t] = FALSE]
  /\ IF Fixed
       THEN /\ mem' = [mem EXCEPT ![t] =
                 [i \in Ids |-> IF store[i] # seen[t][i] THEN store[i] ELSE mem[t][i]]]
            /\ seen' = [seen EXCEPT ![t] = store]
       ELSE UNCHANGED <<mem, seen>>
  /\ UNCHANGED <<store, ops, last>>

Next ==
  \/ \E t \in Tabs :
       \/ Hear(t)
       \/ \E i \in Ids : Change(t, i) \/ Forget(t, i)

Spec == Init /\ [][Next]_vars

TypeOK ==
  /\ store \in History
  /\ \A t \in Tabs : mem[t] \in History /\ seen[t] \in History

Settled == \A t \in Tabs : ~heard[t]

\* Each presentation's saved history is the last thing some tab did to it:
\* one tab never wipes the history another tab kept for another presentation.
HistoryKept == Settled => \A i \in Ids : store[i] = last[i]

\* Once every tab has heard the others, every tab would undo the same way.
TabsAgree == Settled => \A t \in Tabs : mem[t] = store

=============================================================================
