import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import useAuth from '../src/hooks/useAuth';
import { db, collection, query, onSnapshot, orderBy } from '../src/firebase/firestore';

export default function AddressListScreen() {
    const { user } = useAuth();
    const [addresses, setAddresses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    useEffect(() => {
        if (user?.uid) {
            const unsub = onSnapshot(
                query(collection(db, 'users', user.uid, 'addresses'), orderBy('createdAt', 'desc')),
                (snap) => {
                    const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    setAddresses(list);
                    const defaultAddr = list.find((a: any) => a.isDefault);
                    if (defaultAddr && !selectedId) {
                        setSelectedId(defaultAddr.id);
                    }
                    setLoading(false);
                }
            );
            return () => unsub();
        }
    }, [user]);

    const handleContinue = () => {
        if (!selectedId) {
            alert("Please select an address");
            return;
        }
        router.push({ pathname: "/payment", params: { addressId: selectedId } });
    };

    if (loading) return <ActivityIndicator style={{ flex: 1 }} />;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Select Address</Text>
                <TouchableOpacity style={styles.addButton} onPress={() => router.push("/address-add")}>
                    <Text style={styles.addButtonText}>+ Add New</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={addresses}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={[styles.addressCard, selectedId === item.id && styles.selectedCard]}
                        onPress={() => setSelectedId(item.id)}
                    >
                        <View style={styles.radioRow}>
                            <View style={[styles.radio, selectedId === item.id && styles.radioActive]}>
                                {selectedId === item.id && <View style={styles.radioInner} />}
                            </View>
                            <View style={styles.info}>
                                <Text style={styles.name}>{item.name}</Text>
                                <Text style={styles.phone}>{item.phone}</Text>
                                <Text style={styles.addressLine}>{item.line1}, {item.line2}</Text>
                                <Text style={styles.city}>{item.city}, {item.state} - {item.pincode}</Text>
                                {item.isDefault && <Text style={styles.defaultLabel}>Default</Text>}
                            </View>
                        </View>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>No addresses found. Add one to continue.</Text>
                    </View>
                }
            />

            <TouchableOpacity
                style={[styles.continueButton, !selectedId && styles.disabledButton]}
                onPress={handleContinue}
                disabled={!selectedId}
            >
                <Text style={styles.continueButtonText}>Continue to Payment</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff', paddingTop: 50 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
    title: { fontSize: 24, fontWeight: 'bold' },
    addButton: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#f0f0f0' },
    addButtonText: { color: '#007AFF', fontWeight: 'bold' },
    list: { paddingHorizontal: 20 },
    addressCard: {
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#eee',
        marginBottom: 12,
        backgroundColor: '#fff'
    },
    selectedCard: { borderColor: '#007AFF', backgroundColor: '#f0f8ff' },
    radioRow: { flexDirection: 'row' },
    radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#ccc', marginRight: 12, justifyContent: 'center', alignItems: 'center' },
    radioActive: { borderColor: '#007AFF' },
    radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#007AFF' },
    info: { flex: 1 },
    name: { fontSize: 16, fontWeight: 'bold', marginBottom: 2 },
    phone: { fontSize: 14, color: '#666', marginBottom: 4 },
    addressLine: { fontSize: 14, color: '#444' },
    city: { fontSize: 14, color: '#444' },
    defaultLabel: { fontSize: 12, color: 'green', fontWeight: 'bold', marginTop: 4 },
    empty: { padding: 40, alignItems: 'center' },
    emptyText: { color: '#888', textAlign: 'center' },
    continueButton: { backgroundColor: '#007AFF', margin: 20, padding: 16, borderRadius: 12, alignItems: 'center' },
    continueButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    disabledButton: { backgroundColor: '#ccc' }
});
