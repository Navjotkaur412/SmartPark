// package backend;
// import java.util.*;

// class Edge {
//     int dest, weight;
//     Edge(int d, int w) {
//         this.dest = d;
//         this.weight = w;
//     }
// }

// public class Graph {
//     public int V;
//     public List<List<Edge>> adj;
//     public String[] names;

//     public Graph(int V) {
//         this.V = V;
//         adj = new ArrayList<>();
//         names = new String[V];
//         for (int i = 0; i < V; i++) {
//             adj.add(new ArrayList<>());
//         }
//     }

//     public void addEdge(int u, int v, int w) {
//         adj.get(u).add(new Edge(v, w));
//         adj.get(v).add(new Edge(u, w));
//     }
// }
package backend;
import java.util.*;

class Edge {
    int dest, weight;
    public Edge(int d, int w) {
        this.dest = d;
        this.weight = w;
    }
}

public class Graph {
    public int V;
    public List<List<Edge>> adj;
    public String[] names;

    public Graph(int V) {
        this.V = V;
        adj = new ArrayList<>();
        names = new String[V];
        for (int i = 0; i < V; i++) {
            adj.add(new ArrayList<>());
        }
    }

    public void addEdge(int u, int v, int w) {
        adj.get(u).add(new Edge(v, w));
        adj.get(v).add(new Edge(u, w));
    }
}