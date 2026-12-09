import java.util.*;
import java.util.function.*;

/** Finite explicit-state models, not a TLC interpreter or production-code test. */
public class WorkflowCheck {
    record Edge<S>(String action, S state) {}
    record Node<S>(S state, List<String> trace) {}
    record Result(int states, int edges, List<String> counterexample) {}
    static <S> Result check(S initial, Function<S,List<Edge<S>>> next, Predicate<S> invariant) {
        var seen = new HashSet<S>(); var q = new ArrayDeque<Node<S>>();
        seen.add(initial); q.add(new Node<>(initial,List.of()));
        int edges=0; List<String> bad=null;
        while(!q.isEmpty()) {
            var n=q.remove();
            if(!invariant.test(n.state()) && bad==null) bad=n.trace();
            for(var e:next.apply(n.state())) {
                edges++;
                if(seen.add(e.state())) {
                    var path=new ArrayList<>(n.trace()); path.add(e.action()+" => "+e.state());
                    q.add(new Node<>(e.state(),List.copyOf(path)));
                }
            }
        }
        return new Result(seen.size(),edges,bad);
    }
    static <S> void edge(List<Edge<S>> edges,String action,S state){edges.add(new Edge<>(action,state));}
    static <S> void run(String name,S init, Function<Boolean,Function<S,List<Edge<S>>>> model, Predicate<S> inv) {
        for(boolean fixed:new boolean[]{false,true}) {
            var r=check(init,model.apply(fixed),inv);
            System.out.printf("%s / %s: %d states, %d transitions, %s%n",name,fixed?"proposed":"current abstraction",r.states(),r.edges(),r.counterexample()==null?"PASS":"FAIL");
            if(r.counterexample()!=null) for(String s:r.counterexample())System.out.println("  "+s);
            if((r.counterexample()==null)!=fixed)throw new AssertionError("Unexpected result: "+name);
        }
    }
    // Two documents each contain a byte-identical slide X. A job stores its origin
    // as a ghost variable; current findSlide only tests content and index.
    record Slide(int open,int origin,boolean changedA,boolean changedB,boolean wrong) {}
    static List<Edge<Slide>> slide(Slide s,boolean fixed) {
        var e=new ArrayList<Edge<Slide>>();
        edge(e,"switch document",new Slide(1-s.open,s.origin,s.changedA,s.changedB,s.wrong));
        if(s.origin<0 && !(s.open==0?s.changedA:s.changedB))edge(e,"start job",new Slide(s.open,s.open,s.changedA,s.changedB,s.wrong));
        if(s.origin>=0) {
            boolean matches=!(s.open==0?s.changedA:s.changedB);
            boolean apply=matches&&(!fixed||s.open==s.origin);
            edge(e,"complete job",new Slide(s.open,-1,s.changedA||apply&&s.open==0,s.changedB||apply&&s.open==1,s.wrong||apply&&s.origin!=s.open));
        }
        return e;
    }
    // Two independent creates. localStorage read/merge and write are separate
    // operations. Proposed cross-tab lock covers the entire transaction.
    record Library(int store,int stageA,int stageB,int snapshotA,int snapshotB) {}
    static List<Edge<Library>> library(Library s,boolean fixed) {
        var e=new ArrayList<Edge<Library>>();
        if(s.stageA==0&&(!fixed||s.stageB!=1))edge(e,"A reads and merges A",new Library(s.store,1,s.stageB,s.store|1,s.snapshotB));
        if(s.stageB==0&&(!fixed||s.stageA!=1))edge(e,"B reads and merges B",new Library(s.store,s.stageA,1,s.snapshotA,s.store|2));
        if(s.stageA==1)edge(e,"A writes snapshot",new Library(s.snapshotA,2,s.stageB,s.snapshotA,s.snapshotB));
        if(s.stageB==1)edge(e,"B writes snapshot",new Library(s.snapshotB,s.stageA,2,s.snapshotA,s.snapshotB));
        return e;
    }
    // A clipboard paste creates document B; the toast remains while user edits.
    // Proposed contract: stale toast cannot discard subsequent edits or redo.
    record Paste(int phase,boolean edited,boolean lost) {}
    static List<Edge<Paste>> paste(Paste s,boolean fixed) {
        var e=new ArrayList<Edge<Paste>>();
        if(s.phase==0)edge(e,"paste new presentation B",new Paste(1,false,false));
        if(s.phase==1&&!s.edited)edge(e,"edit B",new Paste(1,true,false));
        if(s.phase==1)edge(e,"click paste Undo toast",new Paste(2,s.edited,s.lost||s.edited&&!fixed));
        return e;
    }
    // Admission reservation for one visitor, cap is 3; old request
    // admitted near the end of epoch 0 fails shortly after its TTL expires.
    // One earlier successful request established the TTL; count starts at 1.
    // The failed request's release must not decrement a different window.
    record Quota(int epoch,int old,int counter,int admittedNew,boolean bad) {}
    static List<Edge<Quota>> quota(Quota s,boolean fixed) {
        var e=new ArrayList<Edge<Quota>>();
        if(s.epoch==0&&s.old==0)edge(e,"admit old request",new Quota(0,1,s.counter+1,0,false));
        if(s.epoch==0&&s.old==1)edge(e,"visitor TTL expires",new Quota(1,1,0,0,false));
        if(s.epoch==1&&s.counter<3&&s.admittedNew<4)edge(e,"admit new request",new Quota(1,s.old,s.counter+1,s.admittedNew+1,s.bad||s.admittedNew==3));
        if(s.old==1)edge(e,"old request fails and releases",new Quota(s.epoch,2,fixed&&s.epoch==1?s.counter:Math.max(0,s.counter-1),s.admittedNew,s.bad));
        return e;
    }
    // Two font requests with independent completion times; track latest intent.
    record Font(int chosen,int applied,int pending,boolean both) {}
    static List<Edge<Font>> font(Font s,boolean fixed) {
        var e=new ArrayList<Edge<Font>>();
        if(s.chosen==0)edge(e,"choose font 1",new Font(1,s.applied,s.pending|1,false));
        if(s.chosen==1)edge(e,"choose font 2",new Font(2,s.applied,s.pending|2,true));
        for(int i=1;i<=2;i++)if((s.pending&i)!=0)edge(e,"font "+i+" resolves",new Font(s.chosen,!fixed||s.chosen==i?i:s.applied,s.pending&~i,s.both));
        return e;
    }
    public static void main(String[] args) {
        run("Slide ownership",new Slide(0,-1,false,false,false),f->s->slide(s,f),s->!s.wrong);
        run("Library atomicity",new Library(0,0,0,0,0),f->s->library(s,f),s->s.stageA!=2||s.stageB!=2||s.store==3);
        run("Paste undo freshness",new Paste(0,false,false),f->s->paste(s,f),s->!s.lost);
        run("Quota window ownership",new Quota(0,0,1,0,false),f->s->quota(s,f),s->!s.bad);
        run("Latest font intent",new Font(0,0,0,false),f->s->font(s,f),s->s.pending!=0||s.chosen==s.applied);
    }
}
