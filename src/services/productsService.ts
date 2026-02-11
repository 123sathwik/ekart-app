import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/firestore";

export const getProducts = async () => {
    const snapshot = await getDocs(collection(db, "products"));
    const products = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
    return products;
};

export const getProductById = async (id: string) => {
    const snap = await getDoc(doc(db, "products", id));
    if (snap.exists()) {
        return { id: snap.id, ...snap.data() };
    }
    return null;
};
