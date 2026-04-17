package backend;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;

public class Server {
    private static final int PORT = 5000;
    private static final ExecutorService pool = Executors.newFixedThreadPool(10);

    public static void main(String[] args) throws Exception {
        System.out.println("╔══════════════════════════════════════╗");
        System.out.println("║   SmartPark Engine  •  Port " + PORT + "     ║");
        System.out.println("╚══════════════════════════════════════╝");

        try (ServerSocket server = new ServerSocket(PORT)) {
            server.setReuseAddress(true);
            while (true) {
                Socket s = server.accept();
                pool.submit(() -> handle(s));
            }
        }
    }

    static void handle(Socket s) {
        try {
            BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream()));
            String requestLine = in.readLine();
            if (requestLine == null) { s.close(); return; }

            // Read and discard headers
            while (true) {
                String line = in.readLine();
                if (line == null || line.isEmpty()) break;
            }

            String out = route(requestLine);
            send(s, out);
        } catch (Exception e) {
            System.err.println("Handler error: " + e.getMessage());
        }
    }

    static String route(String req) {
        try {
            if (req.contains("OPTIONS")) return "{}";

            if (req.contains("/ping"))
                return "{\"status\":\"online\",\"slots\":" + ParkingState.COUNT + "}";

            if (req.contains("/status"))
                return ParkingState.getSystemMap();

            if (req.contains("/stats"))
                return ParkingState.getStats();

            if (req.contains("/find")) {
                int startNode = req.contains("gate=B") ? 1 : 0;
                Graph g = buildGraph();
                DijkstraResult res = Dijkstra.shortestPath(g, startNode);

                int best = -1;
                int minD = Integer.MAX_VALUE;
                for (int i = ParkingState.START; i < ParkingState.START + ParkingState.COUNT; i++) {
                    if (ParkingState.isFree(i) && res.dist[i] < minD) {
                        minD = res.dist[i];
                        best = i;
                    }
                }

                if (best != -1) {
                    String path = PathUtil.getPath(res.parent, best, g);
                    int slotNum = best - 3;
                    String zone = slotNum <= 10 ? "Alpha" : "Beta";
                    return String.format(
                        "{\"id\":%d,\"name\":\"P%d\",\"path\":\"%s\",\"dist\":%d,\"zone\":\"%s\",\"floor\":%d}",
                        best, slotNum, path, minD, zone, (slotNum - 1) / 5 + 1
                    );
                }
                return "{\"error\":\"Full\"}";
            }

            if (req.contains("/book")) {
                int id = Integer.parseInt(req.split("id=")[1].split("[ &\\s]")[0].trim());
                if (!ParkingState.isFree(id)) return "{\"error\":\"Already booked\"}";
                ParkingState.update(id, false);
                int slotNum = id - 3;
                return String.format(
                    "{\"msg\":\"Booking confirmed\",\"slot\":\"P%d\",\"amount\":20,\"ref\":\"SP%05d\"}",
                    slotNum, (int)(Math.random() * 99999)
                );
            }

            if (req.contains("/release")) {
                String numStr = req.split("num=")[1].split("[ &\\s]")[0].trim();
                int slotNum = Integer.parseInt(numStr);
                int id = slotNum + 3;
                if (id < ParkingState.START || id >= ParkingState.START + ParkingState.COUNT)
                    return "{\"error\":\"Invalid slot number\"}";
                ParkingState.update(id, true);
                return "{\"msg\":\"Slot released\",\"slot\":\"P" + slotNum + "\"}";
            }

        } catch (Exception e) {
            return "{\"error\":\"" + e.getMessage() + "\"}";
        }
        return "{\"error\":\"Unknown route\"}";
    }

    static Graph buildGraph() {
        Graph g = new Graph(25);
        g.names[0] = "Gate A";
        g.names[1] = "Gate B";
        g.names[2] = "Zone Alpha";
        g.names[3] = "Zone Beta";
        g.addEdge(0, 2, 5);
        g.addEdge(1, 3, 5);
        g.addEdge(2, 3, 10);
        for (int i = 4; i < 24; i++) {
            g.names[i] = "P" + (i - 3);
            int zone = i < 14 ? 2 : 3;
            g.addEdge(zone, i, (i % 5 + 2) * 2);
        }
        return g;
    }

    static void send(Socket s, String body) throws Exception {
        PrintWriter p = new PrintWriter(new BufferedWriter(new OutputStreamWriter(s.getOutputStream())), false);
        p.print("HTTP/1.1 200 OK\r\n");
        p.print("Content-Type: application/json\r\n");
        p.print("Access-Control-Allow-Origin: *\r\n");
        p.print("Access-Control-Allow-Methods: GET, OPTIONS\r\n");
        p.print("Access-Control-Allow-Headers: *\r\n");
        p.print("Connection: close\r\n");
        p.print("Content-Length: " + body.getBytes().length + "\r\n");
        p.print("\r\n");
        p.print(body);
        p.flush();
        s.close();
    }
}
