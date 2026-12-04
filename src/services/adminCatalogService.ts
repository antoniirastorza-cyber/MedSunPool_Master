import { addDoc, collection, deleteDoc, doc, getDocs, query, updateDoc } from 'firebase/firestore';
import { UnifiedCatalogItem } from '../types/catalog';
import { db } from './firebase';

// Generic CRUD for any collection
export const adminCatalogService = {
  // GET ALL items from a collection
  async getItems(collectionName: string): Promise<UnifiedCatalogItem[]> {
    try {
      const q = query(collection(db, collectionName));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as UnifiedCatalogItem[];
    } catch (error) {
      console.error(`Error fetching ${collectionName}:`, error);
      return [];
    }
  },

  // ADD new item
  async addItem(collectionName: string, item: Omit<UnifiedCatalogItem, 'id'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, collectionName), {
        ...item,
        createdAt: new Date(),
        updatedAt: new Date(),
        active: true, // Default active
      });
      return docRef.id;
    } catch (error) {
      console.error(`Error adding to ${collectionName}:`, error);
      throw error;
    }
  },

  // UPDATE item
  async updateItem(
    collectionName: string,
    id: string,
    updates: Partial<UnifiedCatalogItem>
  ): Promise<void> {
    try {
      const docRef = doc(db, collectionName, id);
      await updateDoc(docRef, {
        ...updates,
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error(`Error updating ${collectionName}/${id}:`, error);
      throw error;
    }
  },

  // DELETE item
  async deleteItem(collectionName: string, id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, collectionName, id));
    } catch (error) {
      console.error(`Error deleting from ${collectionName}:`, error);
      throw error;
    }
  },

  // TOGGLE FIELD (active, visible, etc)
  async toggleField(
    collectionName: string,
    id: string,
    field: keyof UnifiedCatalogItem,
    newValue: boolean
  ): Promise<void> {
    try {
      const docRef = doc(db, collectionName, id);
      await updateDoc(docRef, {
        [field]: newValue,
      });
    } catch (error) {
      console.error(`Error toggling ${field} in ${collectionName}:`, error);
      throw error;
    }
  },
};
