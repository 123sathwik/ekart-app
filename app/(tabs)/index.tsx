import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { getProducts } from "../../src/services/productsService";
import { addToCart } from "../../src/services/cartService";
import useAuth from "../../src/hooks/useAuth";
import { db, collection, onSnapshot, query } from "../../src/firebase/firestore";

export default function HomeScreen() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<any[]>([]);

  const { user } = useAuth();

  useEffect(() => {
    loadProducts();
    // Listen for reviews to update ratings in realtime
    const unsub = onSnapshot(collection(db, "reviews"), (snap) => {
      const list = snap.docs.map(doc => doc.data());
      setReviews(list);
    });
    return () => unsub();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (e) {
      console.error("Failed to load products", e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (product: any, e: any) => {
    e.stopPropagation(); // Prevent navigation to details
    if (!user) return;
    try {
      await addToCart(user.uid, product, 1);
      Alert.alert("Success", "Added to cart");
    } catch (e) {
      console.error("Add to cart failed", e);
      Alert.alert("Error", "Could not add to cart");
    }
  };

  const getProductRating = (productId: string) => {
    const productReviews = reviews.filter(r => r.productId === productId);
    if (productReviews.length === 0) return 0;
    const sum = productReviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / productReviews.length).toFixed(1);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Products</Text>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        numColumns={2}
        renderItem={({ item }) => {
          const rating = getProductRating(item.id);
          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push({ pathname: "/product-details", params: { id: item.id } })}
            >
              <View style={styles.imagePlaceholder}>
                <Text style={styles.imageText}>{item.name[0]}</Text>
              </View>
              <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
              <View style={styles.ratingRow}>
                <Text style={styles.ratingText}>⭐ {Number(rating) > 0 ? rating : "New"}</Text>
              </View>
              <Text style={styles.price}>₹ {item.price}</Text>
              <TouchableOpacity style={styles.addButton} onPress={(e) => handleAddToCart(item, e)}>
                <Text style={styles.addButtonText}>Add to Cart</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", paddingTop: 40 },
  headerTitle: { fontSize: 28, fontWeight: "bold", paddingHorizontal: 16, marginBottom: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { padding: 8 },
  card: {
    flex: 1,
    margin: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#eee",
    elevation: 2,
  },
  imagePlaceholder: { height: 120, backgroundColor: "#eee", borderRadius: 8, justifyContent: "center", alignItems: "center", marginBottom: 8 },
  imageText: { fontSize: 40, color: "#ccc", fontWeight: "bold" },
  name: { fontSize: 16, fontWeight: "bold", marginBottom: 4 },
  ratingRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  ratingText: { fontSize: 12, color: "#666" },
  price: { fontSize: 16, fontWeight: "600", color: "#007AFF", marginBottom: 8 },
  addButton: { backgroundColor: "#000", paddingVertical: 8, borderRadius: 6, alignItems: "center" },
  addButtonText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
});
