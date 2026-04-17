package backend;
import java.util.*;

class DijkstraResult {
    int[] dist;
    int[] parent;

    DijkstraResult(int[] d, int[] p) {
        dist = d;
        parent = p;
    }
}

public class Dijkstra {

    public static DijkstraResult shortestPath(Graph g, int src) {

        int[] dist = new int[g.V];
        int[] parent = new int[g.V];

        Arrays.fill(dist, Integer.MAX_VALUE);
        Arrays.fill(parent, -1);

        dist[src] = 0;

        PriorityQueue<int[]> pq = new PriorityQueue<>((a,b)->a[1]-b[1]);
        pq.add(new int[]{src,0});

        while(!pq.isEmpty()) {
            int[] curr = pq.poll();
            int u = curr[0];

            for(Edge e : g.adj.get(u)) {
                if(dist[u] + e.weight < dist[e.dest]) {
                    dist[e.dest] = dist[u] + e.weight;
                    parent[e.dest] = u;
                    pq.add(new int[]{e.dest, dist[e.dest]});
                }
            }
        }

        return new DijkstraResult(dist, parent);
    }
}