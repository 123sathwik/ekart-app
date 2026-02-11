import {
    db,
    collection,
    addDoc,
    query,
    where,
    orderBy,
    getDocs,
    serverTimestamp
} from '../firebase/firestore';
import { clearCart, CartItem } from './cartService';

export interface Order {
    id?: string;
    userId: string;
    items: CartItem[];
    total: number;
    status: 'pending' | 'processing' | 'shipped' | 'delivered';
    createdAt: any;
}

const COLLECTION_NAME = 'orders';

export const createOrder = async (userId: string, cartItems: CartItem[], total: number) => {
    try {
        const orderData: Order = {
            userId,
            items: cartItems,
            total,
            status: 'pending',
            createdAt: serverTimestamp()
        };

        // Create the order
        const docRef = await addDoc(collection(db, COLLECTION_NAME), orderData);

        // Clear the cart after order
        // In a real app, this should be a transaction or a cloud function trigger.
        await clearCart(userId);

        return docRef.id;
    } catch (error) {
        console.error("Error creating order: ", error);
        throw error;
    }
};

export const getUserOrders = async (userId: string): Promise<Order[]> => {
    try {
        const q = query(
            collection(db, COLLECTION_NAME),
            where("userId", "==", userId),
            orderBy("createdAt", "desc")
        );

        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
    } catch (error) {
        console.error("Error getting user orders: ", error);
        throw error;
    }
};
