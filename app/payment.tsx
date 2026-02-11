import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { useState, useEffect } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { addDoc, collection, serverTimestamp, getDocs, deleteDoc, getDoc, doc } from "firebase/firestore";
import { db } from "@/src/firebase/firestore";
import useAuth from "@/src/hooks/useAuth";
import { getUserCart } from "@/src/hooks/useCart";
import { sendLocalNotification } from "@/src/notifications/registerPush";

export default function PaymentScreen() {
    const { user } = useAuth();
    const { id } = useLocalSearchParams();
    const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
    const [cartItems, setCartItems] = useState<any[]>([]);
    const [total, setTotal] = useState(0);
    const [address, setAddress] = useState<any>(null);

    const { addressId } = useLocalSearchParams();

    const paymentMethods = [
        { id: "upi", label: "UPI", icon: "💳" },
        { id: "card", label: "Card", icon: "💳" },
        { id: "cod", label: "Cash on Delivery", icon: "💵" },
    ];

    useEffect(() => {
        if (user?.uid) {
            loadCartData();
            if (addressId) {
                loadAddress();
            }
        }
    }, [user, addressId]);

    const loadAddress = async () => {
        if (!user?.uid) return;
        try {
            const snap = await getDoc(doc(db, 'users', user.uid, 'addresses', addressId as string));
            if (snap.exists()) {
                setAddress(snap.data());
            }
        } catch (error) {
            console.error("Error loading address:", error);
        }
    }

    const loadCartData = async () => {
        if (!user?.uid) return;
        try {
            const items = await getUserCart(user.uid);
            setCartItems(items);
            const t = items.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
            setTotal(t);
        } catch (error) {
            console.error("Error loading cart for payment:", error);
        }
    };

    const handleConfirmPayment = async () => {
        if (!selectedMethod) {
            Alert.alert("Error", "Please select a payment method");
            return;
        }

        if (!user?.uid) {
            Alert.alert("Error", "User not logged in");
            return;
        }

        try {
            console.log("Payment confirmed with method:", selectedMethod);
            console.log("Starting order creation in Firestore...");

            const orderData = {
                userId: user.uid,
                items: cartItems,
                total: total,
                createdAt: serverTimestamp(),
                status: "placed",
                paymentMethod: selectedMethod,
                addressId: addressId || null,
                address: address || null
            };

            // 1. Create order in Firestore collection "orders"
            const docRef = await addDoc(collection(db, "orders"), orderData);
            console.log("Order saved successfully with ID:", docRef.id);

            // 2. Clear cart after successful order creation
            const cartRef = collection(db, "carts", user.uid, "items");
            const snapshot = await getDocs(cartRef);
            const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
            await Promise.all(deletePromises);
            console.log("Cart cleared successfully");

            // 3. Send local notification
            await sendLocalNotification("Order Placed", "Your order was placed successfully");

            // 4. Show success alert and navigate to orders screen
            Alert.alert(
                "Success",
                "Order placed successfully",
                [
                    {
                        text: "OK",
                        onPress: () => router.replace("/(tabs)/orders")
                    }
                ]
            );
        } catch (error) {
            console.error("Payment confirmation / Order creation failed:", error);
            Alert.alert("Error", "Failed to place order. Please try again.");
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Payment</Text>

            <View style={styles.methodsContainer}>
                <Text style={styles.amountText}>Total Amount: ₹{total.toFixed(2)}</Text>

                {address && (
                    <View style={styles.addressSection}>
                        <Text style={styles.sectionLabel}>Deliver to:</Text>
                        <Text style={styles.addressText}>{address.name}, {address.line1}, {address.city}</Text>
                    </View>
                )}
                {paymentMethods.map((method) => (
                    <TouchableOpacity
                        key={method.id}
                        style={[
                            styles.methodButton,
                            selectedMethod === method.id && styles.methodButtonSelected,
                        ]}
                        onPress={() => setSelectedMethod(method.id)}
                    >
                        <Text style={styles.methodIcon}>{method.icon}</Text>
                        <Text
                            style={[
                                styles.methodLabel,
                                selectedMethod === method.id && styles.methodLabelSelected,
                            ]}
                        >
                            {method.label}
                        </Text>
                        {selectedMethod === method.id && (
                            <View style={styles.checkmark}>
                                <Text style={styles.checkmarkText}>✓</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                ))}
            </View>

            <TouchableOpacity
                style={[
                    styles.confirmButton,
                    (!selectedMethod || cartItems.length === 0) && styles.confirmButtonDisabled,
                ]}
                onPress={handleConfirmPayment}
                disabled={!selectedMethod || cartItems.length === 0}
            >
                <Text style={styles.confirmButtonText}>
                    {cartItems.length === 0 ? "Empty Cart" : "Confirm Payment"}
                </Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: "#f5f5f5",
    },
    title: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#333",
        marginBottom: 30,
        marginTop: 20,
    },
    amountText: {
        fontSize: 20,
        fontWeight: "bold",
        marginBottom: 10,
        color: "#007AFF",
    },
    addressSection: {
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 8,
        marginBottom: 20,
        borderLeftWidth: 4,
        borderLeftColor: '#007AFF'
    },
    sectionLabel: {
        fontSize: 12,
        color: '#888',
        fontWeight: 'bold',
        marginBottom: 4
    },
    addressText: {
        fontSize: 14,
        color: '#333'
    },
    methodsContainer: {
        flex: 1,
    },
    methodButton: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#fff",
        padding: 20,
        borderRadius: 12,
        marginBottom: 16,
        borderWidth: 2,
        borderColor: "#e0e0e0",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    methodButtonSelected: {
        borderColor: "#007AFF",
        backgroundColor: "#f0f8ff",
    },
    methodIcon: {
        fontSize: 28,
        marginRight: 16,
    },
    methodLabel: {
        flex: 1,
        fontSize: 18,
        fontWeight: "600",
        color: "#333",
    },
    methodLabelSelected: {
        color: "#007AFF",
    },
    checkmark: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#007AFF",
        justifyContent: "center",
        alignItems: "center",
    },
    checkmarkText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "bold",
    },
    confirmButton: {
        backgroundColor: "#007AFF",
        padding: 18,
        borderRadius: 12,
        alignItems: "center",
        marginBottom: 20,
    },
    confirmButtonDisabled: {
        backgroundColor: "#ccc",
    },
    confirmButtonText: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "bold",
    },
});
