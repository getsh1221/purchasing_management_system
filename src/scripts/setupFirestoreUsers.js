import { db } from '../config/firebase';
import { collection, addDoc, getDocs, query, where, deleteDoc } from 'firebase/firestore';

/**
 * Script to set up test users in Firestore for role-based authentication
 * 
 * This script creates sample users for each role in the system:
 * - supplier
 * - campus requester
 * - store keeper
 * - purchase team
 * 
 * Each user has a username, password, and role.
 */

// Sample users for each role
const sampleUsers = [
  {
    username: 'supplier1',
    password: 'password123',
    role: 'supplier',
    fullName: 'John Supplier',
    email: 'supplier1@example.com',
    createdAt: new Date()
  },
  {
    username: 'requester1',
    password: 'password123',
    role: 'campus requester',
    fullName: 'Mary Requester',
    email: 'requester1@example.com',
    createdAt: new Date()
  },
  {
    username: 'storekeeper1',
    password: 'password123',
    role: 'store keeper',
    fullName: 'David Keeper',
    email: 'storekeeper1@example.com',
    createdAt: new Date()
  },
  {
    username: 'purchaser1',
    password: 'password123',
    role: 'purchase team',
    fullName: 'Sarah Purchaser',
    email: 'purchaser1@example.com',
    createdAt: new Date()
  }
];

/**
 * Add a user to Firestore
 * @param {Object} userData - User data to add
 * @returns {Promise<string>} - ID of the created user document
 */
const addUser = async (userData) => {
  try {
    // Check if user already exists
    const usersRef = collection(db, 'users');
    const q = query(
      usersRef, 
      where('username', '==', userData.username),
      where('role', '==', userData.role)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      console.log(`User ${userData.username} with role ${userData.role} already exists.`);
      return null;
    }
    
    // Add user to Firestore
    const docRef = await addDoc(collection(db, 'users'), userData);
    console.log(`Added user ${userData.username} with role ${userData.role}. ID: ${docRef.id}`);
    return docRef.id;
  } catch (error) {
    console.error('Error adding user:', error);
    throw error;
  }
};

/**
 * Set up all sample users in Firestore
 */
export const setupUsers = async () => {
  console.log('Setting up sample users in Firestore...');
  
  try {
    for (const user of sampleUsers) {
      await addUser(user);
    }
    console.log('User setup complete!');
  } catch (error) {
    console.error('Error setting up users:', error);
  }
};

/**
 * Clear all users from Firestore (use with caution!)
 */
export const clearUsers = async () => {
  console.log('Clearing all users from Firestore...');
  
  try {
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);
    
    const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
    
    console.log(`Deleted ${querySnapshot.size} users.`);
  } catch (error) {
    console.error('Error clearing users:', error);
  }
};

// Uncomment the line below to run the setup when this file is executed
// setupUsers();
