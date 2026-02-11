import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { getUserCart, removeCartItem, CartItem } from '../../src/hooks/useCart';
import { updateCartItemQty } from '../../src/services/cartService';
import useAuth from '../../src/hooks/useAuth';
import { addDoc, collection, serverTimestamp, getDocs, deleteDoc } from 'firebase/firestore';
import { db } from '../../src/firebase/firestore';

export default function CartScreen() {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadCart = async () => {
    if (user?.uid) {
      setLoading(true);
      try {
        const items = await getUserCart(user.uid);
        setCartItems(items);
      } catch (err) {
        console.error("Failed to load cart", err);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadCart();
  }, [user]);

  const handleRemove = async (itemId: string) => {
    if (!user?.uid) return;
    try {
      await removeCartItem(user.uid, itemId);
      loadCart();
    } catch (error) {
      Alert.alert("Error", "Failed to remove item");
    }
  };

  const handleUpdateQty = async (itemId: string, currentQty: number, change: number) => {
    if (!user?.uid) return;
    const newQty = currentQty + change;

    if (newQty <= 0) {
      handleRemove(itemId);
      return;
    }

    // Optimistic update
    setCartItems(prev => prev.map(item =>
      item.id === itemId ? { ...item, quantity: newQty } : item
    ));

    try {
      await updateCartItemQty(user.uid, itemId, newQty);
    } catch (error) {
      console.error("Failed to update cart quantity", error);
      Alert.alert("Error", "Failed to update quantity");
      loadCart(); // Revert/Reload on error
    }
  };

  const handleCheckout = () => {
    router.push("/address-list");
  };

  const total = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if (loading && cartItems.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 10 }}>Loading cart...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your Cart</Text>
      <FlatList
        data={cartItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{item.name || 'Unknown Item'}</Text>
              <Text style={styles.itemPrice}>Price: {item.price}</Text>

              <View style={styles.qtyContainer}>
                <TouchableOpacity
                  style={styles.qtyButton}
                  onPress={() => handleUpdateQty(item.id, item.quantity, -1)}
                >
                  <Text style={styles.qtyButtonText}>-</Text>
                </TouchableOpacity>

                <Text style={styles.qtyText}>Quantity: {item.quantity}</Text>

                <TouchableOpacity
                  style={styles.qtyButton}
                  onPress={() => handleUpdateQty(item.id, item.quantity, 1)}
                >
                  <Text style={styles.qtyButtonText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => handleRemove(item.id)}
            >
              <Text style={styles.removeButtonText}>Remove</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>Your cart is empty.</Text>}
        refreshing={loading}
        onRefresh={loadCart}
      />
      {cartItems.length > 0 && (
        <View>
          <Text style={styles.totalText}>Total: ₹{total}</Text>
          <TouchableOpacity style={styles.checkoutButton} onPress={handleCheckout}>
            <Text style={styles.checkoutButtonText}>CHECKOUT</Text>
          </TouchableOpacity>
        </View>
      )}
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#eee',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 18,
    fontWeight: '600',
  },
  itemPrice: {
    fontSize: 16,
    color: '#555',
    marginTop: 4,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  qtyButton: {
    backgroundColor: '#ddd',
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 15,
  },
  qtyButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  qtyText: {
    marginHorizontal: 12,
    fontSize: 16,
    fontWeight: '500',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#888',
    marginTop: 32,
  },
  removeButton: {
    backgroundColor: '#ff4444',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginLeft: 10,
  },
  removeButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  totalText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
  },
  checkoutButton: {
    backgroundColor: 'blue',
    padding: 14,
    borderRadius: 8,
    marginTop: 16,
    alignItems: 'center',
  },
  checkoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  }
});
