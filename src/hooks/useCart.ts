import { db, collection, getDocs, deleteDoc, doc, DocumentData } from '../firebase/firestore';

export interface CartItem {
    id: string;
    [key: string]: any;
}

export const getUserCart = async (userId: string): Promise<CartItem[]> => {
    try {
        const cartRef = collection(db, 'carts', userId, 'items');
        const snapshot = await getDocs(cartRef);
        return snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
        }));
    } catch (error) {
        console.error("Error fetching user cart:", error);
        throw error;
    }
};

export const removeCartItem = async (userId: string, itemId: string) => {
    try {
        if (!userId || !itemId) throw new Error("Missing userId or itemId");
        const itemRef = doc(db, 'carts', userId, 'items', itemId);
        await deleteDoc(itemRef);
    } catch (error) {
        console.error("Error removing cart item:", error);
        throw error;
    }
};
