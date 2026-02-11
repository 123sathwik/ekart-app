import React, { useEffect, useState } from "react";
import { View, Text, FlatList, ActivityIndicator, StyleSheet, Pressable, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import { collection, query, where, orderBy, doc, updateDoc, onSnapshot } from "firebase/firestore";
import { db } from "../../src/firebase/firebaseConfig";
import { db as firestoreDb } from "../../src/firebase/firestore";
import { useAuth } from "../../src/hooks/useAuth";

function getStatusColor(status: string) {
    switch (status) {
        case "placed": return "#2ecc71";
        case "processing": return "#f39c12";
        case "shipped": return "#3498db";
        case "cancelled": return "#e74c3c";
        default: return "#777";
    }
}

export default function OrdersScreen() {
    const { user } = useAuth();
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    async function cancelOrder(orderId: string) {
        try {
            await updateDoc(doc(firestoreDb, "orders", orderId), {
                status: "cancelled"
            });
            // No need to manually reload, onSnapshot handles it
        } catch (e) {
            console.log("Cancel order failed", e);
        }
    }

    useEffect(() => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        const q = query(
            collection(db, "orders"),
            where("userId", "==", user.uid),
            orderBy("createdAt", "desc")
        );

        const unsub = onSnapshot(q, (snap) => {
            const list = snap.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setOrders(list);
            setLoading(false);
        }, (error) => {
            console.log("Error fetching orders:", error);
            setLoading(false);
        });

        return () => unsub();
    }, [user?.uid]);

    if (loading) {
        return <ActivityIndicator style={{ marginTop: 50 }} />;
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Your Orders</Text>

            <FlatList
                data={orders}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => {
                    const createdDate = item.createdAt?.seconds
                        ? new Date(item.createdAt.seconds * 1000).toLocaleString()
                        : 'N/A';

                    return (
                        <Pressable
                            style={styles.card}
                            onPress={() =>
                                router.push({
                                    pathname: "/order-details",
                                    params: { id: item.id }
                                })
                            }
                        >
                            <View style={styles.cardContent}>
                                <View style={styles.orderInfo}>
                                    <Text style={styles.orderId}>
                                        Order ID: {item.id ? item.id.slice(0, 8) : 'N/A'}
                                    </Text>
                                    <Text style={styles.total}>Total: ₹{item.total}</Text>
                                    <Text style={styles.date}>{createdDate}</Text>
                                </View>

                                <View
                                    style={[
                                        styles.statusBadge,
                                        { backgroundColor: getStatusColor(item.status) }
                                    ]}
                                >
                                    <Text style={styles.statusText}>{item.status}</Text>
                                </View>
                            </View>

                            {item.status === "placed" && (
                                <TouchableOpacity
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        cancelOrder(item.id);
                                    }}
                                    style={{
                                        backgroundColor: "#e74c3c",
                                        padding: 8,
                                        borderRadius: 8,
                                        marginTop: 8
                                    }}
                                >
                                    <Text style={{ color: "white", fontWeight: "bold", textAlign: "center" }}>
                                        Cancel Order
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </Pressable>
                    );
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: '#fff',
        marginTop: 40,
    },
    title: {
        fontSize: 22,
        fontWeight: "bold",
        marginBottom: 12
    },
    card: {
        padding: 16,
        borderRadius: 12,
        backgroundColor: "#f9f9f9",
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "#e0e0e0",
    },
    cardContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    orderInfo: {
        flex: 1,
    },
    orderId: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    total: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#000',
        marginBottom: 4,
    },
    date: {
        fontSize: 12,
        color: '#666',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        marginLeft: 8,
    },
    statusText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
        textTransform: 'capitalize',
    },
});
