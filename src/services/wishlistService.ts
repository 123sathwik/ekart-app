import {
    db,
    collection,
    doc,
    getDocs,
    setDoc,
    deleteDoc,
    getDoc
} from '../firebase/firestore';
import { Product } from './productsService';

const COLLECTION_NAME = 'wishlist';

// Collection Structure: wishlist/{userId}/items/{productId}

export const addToWishlist = async (userId: string, product: Product) => {
    try {
        if (!product.id) throw new Error("Product ID is required");
        const itemRef = doc(db, COLLECTION_NAME, userId, 'items', product.id);
        await setDoc(itemRef, product);
    } catch (error) {
        console.error("Error adding to wishlist: ", error);
        throw error;
    }
};

export const removeFromWishlist = async (userId: string, productId: string) => {
    try {
        const itemRef = doc(db, COLLECTION_NAME, userId, 'items', productId);
        await deleteDoc(itemRef);
    } catch (error) {
        console.error("Error removing from wishlist: ", error);
        throw error;
    }
};

export const getWishlist = async (userId: string): Promise<Product[]> => {
    try {
        const itemsRef = collection(db, COLLECTION_NAME, userId, 'items');
        const querySnapshot = await getDocs(itemsRef);
        return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
    } catch (error) {
        console.error("Error getting wishlist: ", error);
        throw error;
    }
};

export const isInWishlist = async (userId: string, productId: string): Promise<boolean> => {
    try {
        const itemRef = doc(db, COLLECTION_NAME, userId, 'items', productId);
        const docSnap = await getDoc(itemRef);
        return docSnap.exists();
    } catch (error) {
        console.error("Error checking wishlist: ", error);
        return false;
    }
};
