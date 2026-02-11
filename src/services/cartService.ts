import {
    db,
    collection,
    doc,
    getDocs,
    setDoc,
    deleteDoc,
    updateDoc
} from '../firebase/firestore';
import { Product } from './productsService';

export interface CartItem extends Product {
    quantity: number;
}

// Collection Structure: carts/{userId}/items/{productId}

export const addToCart = async (userId: string, product: Product, quantity: number = 1) => {
    try {
        if (!product.id) throw new Error("Product ID is required");
        const cartItemRef = doc(db, 'carts', userId, 'items', product.id);

        // We overwrite or merge. Here we'll merge to update quantity if needed, 
        // but simpler for now is just set. Real logic might check existence first.
        // For this demo, let's just set the item with quantity.

        await setDoc(cartItemRef, {
            ...product,
            quantity,
            updatedAt: Date.now()
        }, { merge: true });

    } catch (error) {
        console.error("Error adding to cart: ", error);
        throw error;
    }
};

export const removeFromCart = async (userId: string, productId: string) => {
    try {
        const cartItemRef = doc(db, 'carts', userId, 'items', productId);
        await deleteDoc(cartItemRef);
    } catch (error) {
        console.error("Error removing from cart: ", error);
        throw error;
    }
};

export const updateCartItemQty = async (userId: string, productId: string, quantity: number) => {
    try {
        const cartItemRef = doc(db, 'carts', userId, 'items', productId);
        await updateDoc(cartItemRef, { quantity });
    } catch (error) {
        console.error("Error updating cart quantity: ", error);
        throw error;
    }
};

export const getCart = async (userId: string): Promise<CartItem[]> => {
    try {
        const cartItemsRef = collection(db, 'carts', userId, 'items');
        const querySnapshot = await getDocs(cartItemsRef);
        return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CartItem));
    } catch (error) {
        console.error("Error getting cart: ", error);
        throw error;
    }
};

export const clearCart = async (userId: string) => {
    try {
        const cartItemsRef = collection(db, 'carts', userId, 'items');
        const querySnapshot = await getDocs(cartItemsRef);
        const batchPromises = querySnapshot.docs.map((doc) => deleteDoc(doc.ref));
        await Promise.all(batchPromises);
    } catch (error) {
        console.error("Error clearing cart: ", error);
        throw error;
    }
}
