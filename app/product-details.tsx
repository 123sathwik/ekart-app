import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Image, FlatList, TextInput } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { getProductById } from '../src/services/productsService';
import { addToCart } from '../src/services/cartService';
import useAuth from '../src/hooks/useAuth';
import { db, collection, query, where, onSnapshot, addDoc, serverTimestamp } from '../src/firebase/firestore';

export default function ProductDetailsScreen() {
    const { id } = useLocalSearchParams();
    const { user } = useAuth();
    const [product, setProduct] = useState<any>(null);
    const [reviews, setReviews] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (id) {
            loadData();
            const unsub = onSnapshot(
                query(collection(db, 'reviews'), where('productId', '==', id)),
                (snap) => {
                    const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    setReviews(list);
                }
            );
            return () => unsub();
        }
    }, [id]);

    const loadData = async () => {
        try {
            const data = await getProductById(id as string);
            setProduct(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddToCart = async () => {
        if (!user) return;
        try {
            await addToCart(user.uid, product, 1);
            Alert.alert("Success", "Added to cart");
        } catch (error) {
            Alert.alert("Error", "Failed to add to cart");
        }
    };

    const handleSubmitReview = async () => {
        if (!user) return;
        if (!comment.trim()) {
            Alert.alert("Error", "Please enter a comment");
            return;
        }

        const alreadyReviewed = reviews.some(r => r.userId === user.uid);
        if (alreadyReviewed) {
            Alert.alert("Error", "You have already reviewed this product");
            return;
        }

        setIsSubmitting(true);
        try {
            await addDoc(collection(db, 'reviews'), {
                productId: id,
                userId: user.uid,
                rating,
                comment: comment.trim(),
                createdAt: serverTimestamp()
            });
            setComment('');
            setRating(5);
            Alert.alert("Success", "Review submitted");
        } catch (error) {
            Alert.alert("Error", "Failed to submit review");
        } finally {
            setIsSubmitting(false);
        }
    };

    const avgRating = reviews.length > 0
        ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
        : "No ratings";

    if (loading) return <ActivityIndicator style={{ flex: 1 }} />;
    if (!product) return <View style={styles.center}><Text>Product not found</Text></View>;

    return (
        <ScrollView style={styles.container}>
            <View style={styles.imagePlaceholder}>
                <Text style={styles.imageText}>{product.name[0]}</Text>
            </View>

            <View style={styles.infoSection}>
                <Text style={styles.name}>{product.name}</Text>
                <Text style={styles.price}>₹ {product.price}</Text>
                <View style={styles.ratingRow}>
                    <Text style={styles.avgRating}>⭐ {avgRating}</Text>
                    <Text style={styles.reviewCount}>({reviews.length} reviews)</Text>
                </View>
                <Text style={styles.description}>{product.description || "No description available."}</Text>

                <TouchableOpacity style={styles.cartButton} onPress={handleAddToCart}>
                    <Text style={styles.cartButtonText}>Add to Cart</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.reviewSection}>
                <Text style={styles.sectionTitle}>Reviews</Text>

                <View style={styles.addReviewCard}>
                    <Text style={styles.addReviewTitle}>Write a Review</Text>
                    <View style={styles.starContainer}>
                        {[1, 2, 3, 4, 5].map(num => (
                            <TouchableOpacity key={num} onPress={() => setRating(num)}>
                                <Text style={[styles.star, rating >= num && styles.activeStar]}>★</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    <TextInput
                        style={styles.input}
                        placeholder="Share your thoughts..."
                        value={comment}
                        onChangeText={setComment}
                        multiline
                    />
                    <TouchableOpacity
                        style={[styles.submitButton, isSubmitting && styles.disabledButton]}
                        onPress={handleSubmitReview}
                        disabled={isSubmitting}
                    >
                        <Text style={styles.submitButtonText}>{isSubmitting ? "Submitting..." : "Post Review"}</Text>
                    </TouchableOpacity>
                </View>

                {reviews.map(item => (
                    <View key={item.id} style={styles.reviewCard}>
                        <View style={styles.reviewHeader}>
                            <Text style={styles.reviewStars}>{"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)}</Text>
                            <Text style={styles.reviewDate}>
                                {item.createdAt?.seconds ? new Date(item.createdAt.seconds * 1000).toLocaleDateString() : ""}
                            </Text>
                        </View>
                        <Text style={styles.reviewComment}>{item.comment}</Text>
                    </View>
                ))}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    imagePlaceholder: { height: 300, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' },
    imageText: { fontSize: 80, fontWeight: 'bold', color: '#ccc' },
    infoSection: { padding: 20 },
    name: { fontSize: 24, fontWeight: 'bold', marginBottom: 8 },
    price: { fontSize: 20, color: '#007AFF', fontWeight: 'bold', marginBottom: 12 },
    ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    avgRating: { fontSize: 18, fontWeight: 'bold', marginRight: 8 },
    reviewCount: { fontSize: 14, color: '#666' },
    description: { fontSize: 16, color: '#444', lineHeight: 24, marginBottom: 20 },
    cartButton: { backgroundColor: '#007AFF', padding: 16, borderRadius: 12, alignItems: 'center' },
    cartButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    reviewSection: { padding: 20, backgroundColor: '#f9f9f9' },
    sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16 },
    addReviewCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 20, elevation: 2 },
    addReviewTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
    starContainer: { flexDirection: 'row', marginBottom: 12 },
    star: { fontSize: 30, color: '#ddd' },
    activeStar: { color: '#FFD700' },
    input: { borderWidth: 1, borderColor: '#eee', borderRadius: 8, padding: 12, height: 80, textAlignVertical: 'top', marginBottom: 12 },
    submitButton: { backgroundColor: '#000', padding: 12, borderRadius: 8, alignItems: 'center' },
    submitButtonText: { color: '#fff', fontWeight: 'bold' },
    disabledButton: { opacity: 0.5 },
    reviewCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, elevation: 1 },
    reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    reviewStars: { fontSize: 14, color: '#FFD700' },
    reviewDate: { fontSize: 12, color: '#999' },
    reviewComment: { fontSize: 14, color: '#333' }
});
