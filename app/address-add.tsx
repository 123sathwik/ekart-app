import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import useAuth from '../src/hooks/useAuth';
import { db, collection, addDoc, serverTimestamp, getDocs, doc, updateDoc, writeBatch } from '../src/firebase/firestore';

export default function AddressAddScreen() {
    const { user } = useAuth();
    const [form, setForm] = useState({
        name: '',
        phone: '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        pincode: '',
        isDefault: false
    });
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        if (!user) return;
        const { name, phone, line1, city, state, pincode } = form;
        if (!name || !phone || !line1 || !city || !state || !pincode) {
            Alert.alert("Error", "Please fill all required fields");
            return;
        }

        setIsSaving(true);
        try {
            const addressRef = collection(db, 'users', user.uid, 'addresses');
            const snapshot = await getDocs(addressRef);
            const isFirst = snapshot.empty;

            const newAddress = {
                ...form,
                isDefault: isFirst || form.isDefault,
                createdAt: serverTimestamp()
            };

            // If this is set as default, we need to unset others
            if (newAddress.isDefault && !isFirst) {
                const batch = writeBatch(db);
                snapshot.docs.forEach(d => {
                    if (d.data().isDefault) {
                        batch.update(d.ref, { isDefault: false });
                    }
                });
                await batch.commit();
            }

            await addDoc(addressRef, newAddress);
            Alert.alert("Success", "Address saved");
            router.back();
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Failed to save address");
        } finally {
            setIsSaving(false);
        }
    };

    const updateForm = (key: string, val: any) => setForm(prev => ({ ...prev, [key]: val }));

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.title}>Add New Address</Text>

            <View style={styles.section}>
                <TextInput style={styles.input} placeholder="Full Name *" value={form.name} onChangeText={t => updateForm('name', t)} />
                <TextInput style={styles.input} placeholder="Phone Number *" value={form.phone} onChangeText={t => updateForm('phone', t)} keyboardType="phone-pad" />
                <TextInput style={styles.input} placeholder="Address Line 1 *" value={form.line1} onChangeText={t => updateForm('line1', t)} />
                <TextInput style={styles.input} placeholder="Address Line 2" value={form.line2} onChangeText={t => updateForm('line2', t)} />
                <View style={styles.row}>
                    <TextInput style={[styles.input, { flex: 1, marginRight: 8 }]} placeholder="City *" value={form.city} onChangeText={t => updateForm('city', t)} />
                    <TextInput style={[styles.input, { flex: 1 }]} placeholder="State *" value={form.state} onChangeText={t => updateForm('state', t)} />
                </View>
                <TextInput style={styles.input} placeholder="Pincode *" value={form.pincode} onChangeText={t => updateForm('pincode', t)} keyboardType="numeric" />

                <TouchableOpacity
                    style={styles.defaultRow}
                    onPress={() => updateForm('isDefault', !form.isDefault)}
                >
                    <View style={[styles.checkbox, form.isDefault && styles.checkboxActive]}>
                        {form.isDefault && <Text style={styles.checkboxTick}>✓</Text>}
                    </View>
                    <Text style={styles.defaultText}>Set as default address</Text>
                </TouchableOpacity>
            </View>

            <TouchableOpacity
                style={[styles.saveButton, isSaving && styles.disabledButton]}
                onPress={handleSave}
                disabled={isSaving}
            >
                {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Save Address</Text>}
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff', padding: 20, paddingTop: 60 },
    title: { fontSize: 24, fontWeight: 'bold', marginBottom: 24 },
    section: { marginBottom: 20 },
    input: { borderWidth: 1, borderColor: '#eee', borderRadius: 10, padding: 14, marginBottom: 16, fontSize: 16 },
    row: { flexDirection: 'row' },
    defaultRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
    checkbox: { width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: '#777', marginRight: 10, justifyContent: 'center', alignItems: 'center' },
    checkboxActive: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
    checkboxTick: { color: '#fff', fontWeight: 'bold' },
    defaultText: { fontSize: 16, color: '#444' },
    saveButton: { backgroundColor: '#007AFF', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
    saveButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    disabledButton: { opacity: 0.7 }
});
