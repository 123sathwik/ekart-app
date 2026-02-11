import { View, Text, ActivityIndicator, FlatList, StyleSheet, TouchableOpacity, ScrollView, Alert } from "react-native";
import { useEffect, useState } from "react";
import { useLocalSearchParams, router } from "expo-router";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../src/firebase/firestore";
import { sendLocalNotification } from "../src/notifications/registerPush";

// Get icon for each status
function getStatusIcon(status: string): string {
    switch (status) {
        case "placed":
            return "✓";
        case "packed":
            return "📦";
        case "shipped":
            return "🚚";
        case "delivered":
            return "🏠";
        default:
            return "";
    }
}

// Status Step Component with connecting line and icon
function StatusStep({
    status,
    label,
    isCompleted,
    isCurrent,
    isLast
}: {
    status: string;
    label: string;
    isCompleted: boolean;
    isCurrent: boolean;
    isLast: boolean;
}) {
    const circleColor = isCompleted ? "#2ecc71" : isCurrent ? "#007AFF" : "#d0d0d0";
    const lineColor = isCompleted ? "#2ecc71" : "#e0e0e0";
    const labelColor = isCompleted ? "#2ecc71" : isCurrent ? "#007AFF" : "#999";
    const icon = getStatusIcon(status);

    return (
        <View style={styles.statusStepContainer}>
            <View style={styles.statusStep}>
                <View style={[styles.statusCircle, { backgroundColor: circleColor }]}>
                    <Text style={styles.statusIcon}>{icon}</Text>
                </View>
                {!isLast && <View style={[styles.connectingLine, { backgroundColor: lineColor }]} />}
            </View>
            <Text style={[styles.statusLabel, { color: labelColor }]}>
                {label}
            </Text>
        </View>
    );
}

export default function OrderDetailsScreen() {
    const { id } = useLocalSearchParams();
    const [order, setOrder] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) {
            setLoading(false);
            return;
        }

        const unsub = onSnapshot(doc(db, "orders", String(id)), (snap) => {
            if (snap.exists()) {
                const newData = snap.data();
                setOrder((prev: any) => {
                    if (prev && prev.status !== newData.status) {
                        sendLocalNotification("Order Update", `Order status changed to ${newData.status}`);
                    }
                    return { id: snap.id, ...newData };
                });
            }
            setLoading(false);
        }, (error) => {
            console.error("Error listening to order:", error);
            setLoading(false);
        });

        return () => unsub();
    }, [id]);

    const handleCancelOrder = async () => {
        try {
            if (!id) return;

            await updateDoc(doc(db, "orders", String(id)), {
                status: "cancelled"
            });

            Alert.alert("Success", "Order cancelled");
        } catch (error) {
            console.error("Error cancelling order:", error);
            Alert.alert("Error", "Failed to cancel order");
        }
    };

    const handleReorder = () => {
        // Navigate to cart or product screen
        // For now, just navigate back to home
        router.push("/(tabs)");
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading order details...</Text>
            </View>
        );
    }

    if (!order) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>Order not found</Text>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <Text style={styles.backButtonText}>Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const statusSteps = ["placed", "packed", "shipped", "delivered"];
    const currentStatusIndex = statusSteps.indexOf(order.status);

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Order Details</Text>
                <Text style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
            </View>

            <View style={styles.infoCard}>
                <View style={styles.infoRow}>
                    <Text style={styles.label}>Status:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                        <Text style={styles.statusText}>{order.status}</Text>
                    </View>
                </View>

                <View style={styles.infoRow}>
                    <Text style={styles.label}>Total:</Text>
                    <Text style={styles.totalAmount}>₹{order.total}</Text>
                </View>

                {order.createdAt?.seconds && (
                    <View style={styles.infoRow}>
                        <Text style={styles.label}>Placed on:</Text>
                        <Text style={styles.value}>
                            {new Date(order.createdAt.seconds * 1000).toLocaleString()}
                        </Text>
                    </View>
                )}
            </View>

            {/* Order Status Timeline */}
            {order.status !== "cancelled" && (
                <View style={styles.timelineContainer}>
                    <Text style={styles.timelineTitle}>Order Status</Text>
                    <View style={styles.timelineRow}>
                        {statusSteps.map((status, index) => (
                            <StatusStep
                                key={status}
                                status={status}
                                label={status.charAt(0).toUpperCase() + status.slice(1)}
                                isCompleted={index < currentStatusIndex}
                                isCurrent={index === currentStatusIndex}
                                isLast={index === statusSteps.length - 1}
                            />
                        ))}
                    </View>
                </View>
            )}

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Items ({order.items?.length || 0})</Text>

                <FlatList
                    data={order.items || []}
                    scrollEnabled={false}
                    keyExtractor={(item: any, i) => i.toString()}
                    renderItem={({ item }) => (
                        <View style={styles.itemCard}>
                            <View style={styles.itemInfo}>
                                <Text style={styles.itemName}>{item.name || "Unknown Item"}</Text>
                                <Text style={styles.itemDetails}>
                                    Qty: {item.quantity || item.qty} × ₹{item.price}
                                </Text>
                            </View>
                            <Text style={styles.itemTotal}>
                                ₹{(item.price * (item.quantity || item.qty)).toFixed(2)}
                            </Text>
                        </View>
                    )}
                />
            </View>

            {order.status === "pending" && (
                <TouchableOpacity
                    style={styles.payNowButton}
                    onPress={() =>
                        router.push({
                            pathname: "/payment",
                            params: { id: order.id }
                        })
                    }
                >
                    <Text style={styles.payNowButtonText}>Pay Now</Text>
                </TouchableOpacity>
            )}

            {order.status === "placed" && (
                <TouchableOpacity style={styles.cancelButton} onPress={handleCancelOrder}>
                    <Text style={styles.cancelButtonText}>Cancel Order</Text>
                </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.reorderButton} onPress={handleReorder}>
                <Text style={styles.reorderButtonText}>Reorder Items</Text>
            </TouchableOpacity>

            <View style={{ height: 20 }} />
        </ScrollView>
    );
}

function getStatusColor(status: string) {
    switch (status) {
        case "placed":
            return "#2ecc71";
        case "processing":
            return "#f39c12";
        case "packed":
            return "#3498db";
        case "shipped":
            return "#9b59b6";
        case "delivered":
            return "#27ae60";
        case "cancelled":
            return "#e74c3c";
        default:
            return "#777";
    }
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f5f5f5",
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: "#666",
    },
    errorText: {
        fontSize: 18,
        color: "#e74c3c",
        marginBottom: 20,
    },
    backButton: {
        backgroundColor: "#007AFF",
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
    },
    backButtonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "600",
    },
    header: {
        backgroundColor: "#fff",
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: "#e0e0e0",
    },
    title: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#333",
        marginBottom: 4,
    },
    orderId: {
        fontSize: 14,
        color: "#666",
    },
    infoCard: {
        backgroundColor: "#fff",
        margin: 16,
        padding: 16,
        borderRadius: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    infoRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
    },
    label: {
        fontSize: 16,
        color: "#666",
    },
    value: {
        fontSize: 16,
        color: "#333",
        fontWeight: "500",
    },
    statusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    statusText: {
        color: "#fff",
        fontSize: 14,
        fontWeight: "bold",
        textTransform: "capitalize",
    },
    totalAmount: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#000",
    },
    timelineContainer: {
        backgroundColor: "#fff",
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 16,
        borderRadius: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    timelineTitle: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#333",
        marginBottom: 20,
    },
    timelineRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
    },
    statusStepContainer: {
        flex: 1,
        alignItems: "center",
    },
    statusStep: {
        flexDirection: "row",
        alignItems: "center",
        width: "100%",
        marginBottom: 8,
    },
    statusCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        zIndex: 2,
        justifyContent: "center",
        alignItems: "center",
    },
    statusIcon: {
        fontSize: 16,
        color: "#fff",
    },
    connectingLine: {
        flex: 1,
        height: 2,
        marginLeft: -2,
        zIndex: 1,
    },
    statusLabel: {
        fontSize: 12,
        fontWeight: "500",
        textAlign: "center",
    },
    section: {
        marginHorizontal: 16,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#333",
        marginBottom: 12,
    },
    itemCard: {
        backgroundColor: "#fff",
        padding: 16,
        borderRadius: 8,
        marginBottom: 8,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    itemInfo: {
        flex: 1,
    },
    itemName: {
        fontSize: 16,
        fontWeight: "600",
        color: "#333",
        marginBottom: 4,
    },
    itemDetails: {
        fontSize: 14,
        color: "#666",
    },
    itemTotal: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#000",
        marginLeft: 12,
    },
    cancelButton: {
        backgroundColor: "#e74c3c",
        marginHorizontal: 16,
        padding: 16,
        borderRadius: 12,
        alignItems: "center",
        marginBottom: 12,
    },
    cancelButtonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "bold",
    },
    reorderButton: {
        backgroundColor: "#007AFF",
        marginHorizontal: 16,
        padding: 16,
        borderRadius: 12,
        alignItems: "center",
        marginTop: 0,
    },
    reorderButtonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "bold",
    },
    payNowButton: {
        backgroundColor: "#2ecc71",
        marginHorizontal: 16,
        padding: 16,
        borderRadius: 12,
        alignItems: "center",
        marginBottom: 12,
    },
    payNowButtonText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "bold",
    },
});
