// PathUtil.java
package backend;
import java.util.*;

public class PathUtil {
    public static String getPath(int[] parent, int node, Graph g) {
        List<String> path = new ArrayList<>();
        while (node != -1) {
            path.add(g.names[node]);
            node = parent[node];
        }
        Collections.reverse(path);
        return String.join(" → ", path);
    }
}