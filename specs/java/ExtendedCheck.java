import java.util.*;
import java.util.function.*;

/** More finite source-derived abstractions; run with WorkflowCheck.java. */
public class ExtendedCheck extends WorkflowCheck {
    record Chat(int open, int a, int b, int epoch, int jobEpoch, int owner,
                int snapshot, boolean cancelled, boolean wrong) {
        int version() { return open == 0 ? a : b; }
        boolean stale() { return cancelled || epoch != jobEpoch || open != owner || version() != snapshot; }
    }
    static List<Edge<Chat>> chat(Chat s, boolean fixed) {
        var e = new ArrayList<Edge<Chat>>();
        if (s.epoch < 3) edge(e, "switch presentation", new Chat(1-s.open,s.a,s.b,s.epoch+1,s.jobEpoch,s.owner,s.snapshot,s.cancelled,s.wrong));
        if (s.version() < 2) edge(e, "edit current Markdown", new Chat(s.open,s.a+(s.open==0?1:0),s.b+(s.open==1?1:0),s.epoch,s.jobEpoch,s.owner,s.snapshot,s.cancelled,s.wrong));
        if (s.owner < 0) edge(e,"send AI request",new Chat(s.open,s.a,s.b,s.epoch,s.epoch,s.open,s.version(),false,s.wrong));
        if (s.owner >= 0) {
            edge(e,"cancel request",new Chat(s.open,s.a,s.b,s.epoch,s.jobEpoch,s.owner,s.snapshot,true,s.wrong));
            boolean apply = !fixed || !s.stale();
            edge(e,"deliver buffered validated response",new Chat(s.open,s.a,s.b,s.epoch,-1,-1,-1,false,s.wrong||(apply&&s.stale())));
        }
        return e;
    }
    record Start(int pending, int submitted, boolean local, boolean open, boolean wrong) {}
    static List<Edge<Start>> start(Start s, boolean fixed) {
        var e = new ArrayList<Edge<Start>>();
        if(!s.local) edge(e,"local status becomes available",new Start(s.pending,s.submitted,true,s.open,s.wrong));
        if(s.open && (!fixed || s.pending==0)) {
            if(s.local) edge(e,"submit local request",new Start(s.pending,s.submitted,true,false,s.wrong||s.pending>0));
            else if(s.submitted<2) edge(e,"submit free draft (keyboard or button)",new Start(s.pending+1,s.submitted+1,false,true,s.wrong||s.pending>0));
        }
        if(s.open && s.pending==0) edge(e,"close",new Start(0,s.submitted,s.local,false,s.wrong));
        if(s.pending>0) {
            edge(e,"draft fails",new Start(s.pending-1,s.submitted,s.local,s.open,s.wrong));
            edge(e,"draft succeeds",new Start(s.pending-1,s.submitted,s.local,false,s.wrong||!s.open));
        }
        return e;
    }
    record Player(int count,int index,boolean playing,boolean loop,int queued,boolean wrong) {}
    static List<Edge<Player>> player(Player s,boolean fixed) {
        var e = new ArrayList<Edge<Player>>();
        for(int n=0;n<=3;n++) edge(e,"edit slide count to "+n,new Player(n,n>0?Math.min(s.index,n-1):s.index,s.playing,s.loop,s.queued,s.wrong));
        int last=s.count-1; if(fixed)last=Math.max(0,last);
        edge(e,"last-slide shortcut",new Player(s.count,last,false,s.loop,s.queued,s.wrong||last<0));
        edge(e,"toggle loop",new Player(s.count,s.index,s.playing,!s.loop,s.queued,s.wrong));
        if(s.count>0 || s.playing || !fixed) edge(e,"toggle autoplay",new Player(s.count,s.index,!s.playing,s.loop,s.queued,s.wrong));
        if(s.playing && s.count>0 && s.queued==0)edge(e,"timer queued",new Player(s.count,s.index,s.playing,s.loop,s.count,s.wrong));
        edge(e,"stop",new Player(s.count,s.index,false,s.loop,s.queued,s.wrong));
        if(s.queued>0){
            int i=fixed?Math.min(s.index,s.queued-1):s.index;
            boolean ignored=fixed&&!s.playing;
            boolean play=ignored?s.playing:(i!=s.queued-1||s.loop);
            int landed=ignored?s.index:play?(i+1)%s.queued:i;
            edge(e,"deliver queued tick",new Player(s.count,landed,play,s.loop,0,s.wrong||(!s.playing&&play)||landed<0));
        }
        return e;
    }
    record Export(int current, int version, int captured, boolean busy, boolean wrong) {}
    static List<Edge<Export>> export(Export s,boolean fixed) {
        var e=new ArrayList<Edge<Export>>();
        edge(e,"switch document",new Export(1-s.current,s.version,s.captured,s.busy,s.wrong));
        if(s.version<2) edge(e,"edit",new Export(s.current,s.version+1,s.captured,s.busy,s.wrong));
        if(!s.busy) edge(e,"start download",new Export(s.current,s.version,3*s.current+s.version,true,s.wrong));
        if(s.busy) {
            int actual=fixed?s.captured:3*s.current+s.version;
            edge(e,"finish HTML/PDF",new Export(s.current,s.version,-1,false,s.wrong||actual!=s.captured));
            edge(e,"download fails",new Export(s.current,s.version,-1,false,s.wrong));
        }
        return e;
    }
    record Share(int saved,int view,boolean shared,boolean kept,boolean wrong) {}
    static List<Edge<Share>> share(Share s,boolean fixed) {
        var e=new ArrayList<Edge<Share>>();
        if(!s.shared&&!s.kept)edge(e,"open shared link",new Share(s.saved,1,true,false,s.wrong));
        if(s.shared){
            if(s.view<2)edge(e,"change shared appearance",new Share(fixed?s.saved:s.view+1,s.view+1,true,false,s.wrong||!fixed));
            edge(e,"leave link",new Share(s.saved,0,false,false,s.wrong));
            edge(e,"keep copy",new Share(s.saved,s.view,false,true,s.wrong));
        }
        return e;
    }
    public static void main(String[] args) {
        run("Chat snapshot and cancellation",new Chat(0,0,0,0,-1,-1,-1,false,false),f->s->chat(s,f),s->!s.wrong);
        run("Start screen single flight",new Start(0,0,false,true,false),f->s->start(s,f),s->!s.wrong);
        run("Player queued events",new Player(2,0,false,false,0,false),f->s->player(s,f),s->!s.wrong);
        // These two compare the existing contract against hypothetical regressions, not current bugs.
        run("Export snapshot (mutation control)",new Export(0,0,-1,false,false),f->s->export(s,f),s->!s.wrong);
        run("Shared view isolation (mutation control)",new Share(0,0,false,false,false),f->s->share(s,f),s->!s.wrong);
    }
}
