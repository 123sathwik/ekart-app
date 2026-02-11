import { useState, useEffect } from 'react';
import { getUserOrders, Order } from '../services/ordersService';
import useAuth from './useAuth';

export const useOrders = () => {
    const { user } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!user) {
            setOrders([]);
            return;
        }

        const fetchOrders = async () => {
            try {
                setLoading(true);
                const data = await getUserOrders(user.uid);
                setOrders(data);
            } catch (err: any) {
                setError(err.message || 'Failed to fetch orders');
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [user]);

    return { orders, loading, error };
};
