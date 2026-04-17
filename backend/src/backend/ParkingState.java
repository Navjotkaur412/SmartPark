package backend;
import java.util.concurrent.ConcurrentHashMap;
import java.util.Map;

public class ParkingState {
    private static final Map<Integer, Boolean> slots = new ConcurrentHashMap<>();
    public static final int START = 4;
    public static final int COUNT = 20;

    static {
        for (int i = START; i < START + COUNT; i++) {
            slots.put(i, Math.random() > 0.4); // ~60% free initially
        }
        // Always ensure at least 3 free slots
        slots.put(START + 2, true);
        slots.put(START + 7, true);
        slots.put(START + 14, true);
    }

    public static boolean isFree(int i) { return slots.getOrDefault(i, false); }
    public static void update(int i, boolean status) { slots.put(i, status); }

    public static String getSystemMap() {
        StringBuilder sb = new StringBuilder("{");
        for (int i = START; i < START + COUNT; i++) {
            if (i > START) sb.append(",");
            sb.append("\"P").append(i - 3).append("\":").append(slots.get(i));
        }
        return sb.append("}").toString();
    }

    public static String getStats() {
        int free = 0, occupied = 0;
        for (int i = START; i < START + COUNT; i++) {
            if (slots.getOrDefault(i, false)) free++; else occupied++;
        }
        double pct = Math.round((occupied * 100.0 / COUNT) * 10.0) / 10.0;
        return String.format("{\"total\":%d,\"free\":%d,\"occupied\":%d,\"pct\":%.1f}", COUNT, free, occupied, pct);
    }
}
