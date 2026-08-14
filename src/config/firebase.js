// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where, doc, getDoc, updateDoc, addDoc, deleteDoc, serverTimestamp, orderBy, limit, onSnapshot, arrayUnion } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { Platform } from "react-native";
import { getDatabase, ref as databaseRef, set, push, serverTimestamp as rtdbServerTimestamp, query as rtdbQuery, orderByChild as rtdbOrderByChild, equalTo as rtdbEqualTo, onValue as rtdbOnValue, off as rtdbOff, limitToLast as rtdbLimitToLast } from "firebase/database";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBy-1A-TAW_RHw12W3wYTuU8OqWVKqsf8U",
  authDomain: "abstore-40fc6.firebaseapp.com",
  projectId: "abstore-40fc6",
  storageBucket: "abstore-40fc6.appspot.com",
  messagingSenderId: "29280553081",
  appId: "1:29280553081:web:235a8379384fcaf8d66ca8",
  databaseURL: "https://abstore-40fc6-default-rtdb.firebaseio.com"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);
const rtdb = getDatabase(app);

// Function to authenticate users based on username, password, and role
const authenticateUser = async (username, password, role) => {
  try {
    const usersRef = collection(db, "users");
    
    // First, check if the user exists with the given credentials
    const q = query(
      usersRef, 
      where("username", "==", username),
      where("password", "==", password),
      where("role", "==", role)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      // User found with matching credentials
      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data();
      
      // Check if the user's status is Active
      if (userData.status && userData.status.toLowerCase() === 'active') {
        return {
          success: true,
          user: {
            id: userDoc.id,
            ...userData
          }
        };
      } else {
        // User account is not active
        return {
          success: false,
          message: "Your account is not active. Please contact the administrator."
        };
      }
    } else {
      // No matching user found
      return {
        success: false,
        message: "Invalid credentials or role"
      };
    }
  } catch (error) {
    console.error("Authentication error:", error);
    return {
      success: false,
      message: "Authentication failed",
      error
    };
  }
};

// Function to update user credentials
const updateUserCredentials = async (userId, newUsername, newPassword) => {
  try {
    // Check if the new username is already taken by another user
    if (newUsername) {
      const usersRef = collection(db, "users");
      const q = query(
        usersRef,
        where("username", "==", newUsername)
      );
      
      const querySnapshot = await getDocs(q);
      
      // If username exists and belongs to a different user, return error
      if (!querySnapshot.empty && querySnapshot.docs[0].id !== userId) {
        return {
          success: false,
          message: "Username already taken"
        };
      }
    }
    
    // Update the user document
    const userRef = doc(db, "users", userId);
    const updateData = {};
    
    if (newUsername) updateData.username = newUsername;
    if (newPassword) updateData.password = newPassword;
    
    await updateDoc(userRef, updateData);
    
    return {
      success: true,
      message: "Credentials updated successfully"
    };
  } catch (error) {
    console.error("Credential update error:", error);
    return {
      success: false,
      message: "Failed to update credentials",
      error
    };
  }
};

// Function to upload images to Firebase Storage
const uploadImages = async (images, requestId) => {
  const imageUrls = [];
  
  // Check if we're running in a web environment
  const isWeb = typeof window !== 'undefined' && window.location.hostname === 'localhost';
  
  // If we're on web and in development mode (localhost), we'll skip actual image uploads
  // due to CORS restrictions, but still save placeholder URLs
  if (isWeb) {
    console.warn('Image upload skipped in web development environment due to CORS restrictions.');
    
    // Return placeholder URLs for development testing
    return images.map((_, index) => `placeholder-image-${index}-for-request-${requestId}`);
  }
  
  // For production or native platforms, proceed with normal upload
  for (let i = 0; i < images.length; i++) {
    try {
      const image = images[i];
      const imageUri = image.uri;
      
      // Create a reference to the image in Firebase Storage
      const storageRef = ref(storage, `requestImages/${requestId}/${i}`);
      
      // Fetch the image
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      // Upload the image
      await uploadBytes(storageRef, blob);
      
      // Get the download URL
      const downloadUrl = await getDownloadURL(storageRef);
      imageUrls.push(downloadUrl);
    } catch (error) {
      console.error(`Error uploading image ${i}:`, error);
      // Add a placeholder for failed uploads
      imageUrls.push(`failed-to-upload-image-${i}`);
    }
  }
  
  return imageUrls;
};

// Function to submit a purchase request
const submitPurchaseRequest = async (requestData, images) => {
  try {
    // Add the request to Firestore
    const requestsRef = collection(db, "Campus Requests");
    const docRef = await addDoc(requestsRef, {
      ...requestData,
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    // If there are images, upload them
    let imageUrls = [];
    if (images && images.length > 0) {
      try {
        imageUrls = await uploadImages(images, docRef.id);
        
        // Update the document with image URLs
        await updateDoc(docRef, { imageUrls });
      } catch (imageError) {
        console.error("Error uploading images:", imageError);
        // Continue with the submission even if image upload fails
        await updateDoc(docRef, { 
          imageUrls: [],
          imageUploadError: "Failed to upload images" 
        });
      }
    }
    
    return {
      success: true,
      requestId: docRef.id,
      message: "Request submitted successfully"
    };
  } catch (error) {
    console.error("Request submission error:", error);
    return {
      success: false,
      message: "Failed to submit request",
      error
    };
  }
};

// Function to fetch purchase requests for the Purchase Team
const fetchPurchaseRequests = async () => {
  try {
    // Reference to the Campus Requests collection
    const requestsRef = collection(db, "Campus Requests");
    
    // Query for all purchase requests (no status filter)
    const q = query(requestsRef);
    
    const querySnapshot = await getDocs(q);
    
    // Transform the data
    const requests = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      requests.push({
        id: doc.id,
        ...data,
        // Convert Firestore timestamp to string for easier handling
        createdAt: data.createdAt ? data.createdAt.toDate().toISOString() : null,
        updatedAt: data.updatedAt ? data.updatedAt.toDate().toISOString() : null,
      });
    });
    
    return {
      success: true,
      requests
    };
  } catch (error) {
    console.error("Error fetching purchase requests:", error);
    return {
      success: false,
      message: "Failed to fetch purchase requests",
      error
    };
  }
};

// Function to register a stored item in the inventory
const registerStoredItem = async (itemData) => {
  try {
    // Add the item to Firestore
    const storedItemsRef = collection(db, "StoredItem");
    
    // Format the data with timestamps
    const formattedData = {
      ...itemData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      // Convert the receivedDate to a Firestore timestamp if it's a Date object
      receivedDate: itemData.receivedDate instanceof Date 
        ? itemData.receivedDate.toISOString() 
        : itemData.receivedDate
    };
    
    // Add the document to Firestore
    const docRef = await addDoc(storedItemsRef, formattedData);
    
    return {
      success: true,
      message: "Item registered successfully",
      itemId: docRef.id,
      item: {
        id: docRef.id,
        ...formattedData
      }
    };
  } catch (error) {
    console.error("Error registering stored item:", error);
    return {
      success: false,
      message: "Failed to register item",
      error
    };
  }
};

// Function to fetch stored items from the inventory
const fetchStoredItems = async () => {
  try {
    const storedItemsRef = collection(db, "StoredItem");
    const querySnapshot = await getDocs(storedItemsRef);
    
    const items = [];
    querySnapshot.forEach((doc) => {
      items.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    return {
      success: true,
      items
    };
  } catch (error) {
    console.error("Error fetching stored items:", error);
    return {
      success: false,
      message: "Failed to fetch stored items",
      error
    };
  }
};

// Check item availability in StoredItem collection
const checkItemAvailability = async (itemName, quantityNeeded, usePartialMatch = false) => {
  try {
    if (!itemName || !quantityNeeded) {
      return {
        success: false,
        message: 'Item name and quantity are required'
      };
    }

    console.log(`Checking availability for: "${itemName}", quantity needed: ${quantityNeeded}`);
    
    // Get all items from StoredItem collection
    const storedItemsRef = collection(db, 'StoredItem');
    const querySnapshot = await getDocs(storedItemsRef);
    
    console.log(`Found ${querySnapshot.size} items in StoredItem collection`);
    
    let totalQuantityAvailable = 0;
    const matchingItems = [];
    const searchTermLower = itemName.toLowerCase();
    
    // Check each stored item
    querySnapshot.forEach((doc) => {
      const item = { ...doc.data(), id: doc.id };
      console.log('Checking item:', JSON.stringify(item));
      
      // Determine if there's a match based on matching type
      let isMatch = false;
      const itemNameLower = item.itemName.toLowerCase();
      
      if (usePartialMatch) {
        // Use partial matching (either contains or is contained)
        isMatch = itemNameLower.includes(searchTermLower) || 
                  searchTermLower.includes(itemNameLower);
      } else {
        // Exact match (case-insensitive)
        isMatch = itemNameLower === searchTermLower;
      }
      
      if (isMatch) {
        console.log(`Found matching item: ${item.itemName}, quantity: ${item.quantity}`);
        totalQuantityAvailable += item.quantity;
        matchingItems.push(item);
      }
    });
    
    console.log(`Total quantity available: ${totalQuantityAvailable}, needed: ${quantityNeeded}`);
    
    return {
      success: true,
      totalQuantityAvailable,
      matchingItems,
      searchTerm: itemName,
      matchType: usePartialMatch ? 'partial' : 'exact',
      message: totalQuantityAvailable >= quantityNeeded
        ? `Available: ${totalQuantityAvailable} units`
        : `Insufficient quantity. Only ${totalQuantityAvailable} units available out of ${quantityNeeded} needed.`
    };
    
  } catch (error) {
    console.error('Error checking item availability:', error);
    return {
      success: false,
      message: 'Failed to check item availability'
    };
  }
};

// Function to send a message in the chat using RTDB
const sendMessageRTDB = async (messageData) => {
  console.log("[firebase.js RTDB] sendMessageRTDB called with data:", messageData);
  try {
    const { requestId, ...restOfMessageData } = messageData;
    if (!requestId) {
      return { success: false, message: "Request ID is required for RTDB message" };
    }
    if (!restOfMessageData.text || !restOfMessageData.text.trim()) {
      return { success: false, message: "Message text cannot be empty" };
    }

    const messagesPath = `messages/${requestId}`;
    const newMessageRef = push(databaseRef(rtdb, messagesPath)); // Generates a unique ID for the message
    
    const formattedData = {
      ...restOfMessageData,
      text: restOfMessageData.text.trim(),
      createdAt: rtdbServerTimestamp(), // Use RTDB server timestamp
      senderId: restOfMessageData.senderId || 'unknown',
      senderName: restOfMessageData.senderName || 'Unknown User',
      senderRole: restOfMessageData.senderRole || 'Unknown Role',
      // Keep original timestamp if provided, mainly for consistency with old structure from Firestore
      timestamp: restOfMessageData.timestamp || new Date().toISOString() 
    };

    await set(newMessageRef, formattedData);
    console.log("[firebase.js RTDB] Message sent successfully to path: " + messagesPath + ", ID: " + newMessageRef.key);
    return {
      success: true,
      messageId: newMessageRef.key,
      message: "Message sent successfully (RTDB)"
    };
  } catch (error) {
    console.error("[firebase.js RTDB] Error sending message:", error);
    return {
      success: false,
      message: "Failed to send message (RTDB)",
      error
    };
  }
};

// Function to get chat messages for a specific request using RTDB
const getMessagesRTDB = async (requestId, messageLimit = 50) => {
  console.log(`[firebase.js RTDB] getMessagesRTDB called for requestId: ${requestId}`);
  try {
    if (!requestId) {
      console.warn("[firebase.js RTDB] getMessagesRTDB: No requestId provided.");
      return { success: true, messages: [] };
    }
    const messagesPath = `messages/${requestId}`;
    // Query for messages, order by 'createdAt', limit to the last N messages.
    const messagesQuery = rtdbQuery(databaseRef(rtdb, messagesPath), rtdbOrderByChild('createdAt'), rtdbLimitToLast(messageLimit));

    return new Promise((resolve, reject) => {
      rtdbOnValue(messagesQuery, (snapshot) => {
        console.log(`[firebase.js RTDB] getMessagesRTDB: Snapshot received for ${requestId}. Exists: ${snapshot.exists()}`);
        const messages = [];
        if (snapshot.exists()) {
          snapshot.forEach((childSnapshot) => {
            const messageVal = childSnapshot.val();
            messages.push({
              id: childSnapshot.key,
              ...messageVal,
              // Ensure timestamp is in a consistent ISO string format if needed by UI, 
              // while createdAt is the server-generated number for sorting.
              timestamp: messageVal.timestamp || (messageVal.createdAt ? new Date(messageVal.createdAt).toISOString() : new Date().toISOString()),
              createdAt: messageVal.createdAt // Keep the server timestamp for sorting
            });
          });
        }
        console.log(`[firebase.js RTDB] getMessagesRTDB: Returning ${messages.length} messages for ${requestId}`);
        resolve({ success: true, messages });
      }, (error) => {
        console.error("[firebase.js RTDB] Error in getMessagesRTDB for ${requestId}:", error);
        reject({ success: false, message: "Failed to fetch messages (RTDB)", error });
      }, { onlyOnce: true }); // Fetch data once
    });
  } catch (error) {
    console.error("[firebase.js RTDB] Outer error in getMessagesRTDB for ${requestId}:", error);
    return { success: false, message: "Failed to initiate message fetch (RTDB)", error };
  }
};

// Function to subscribe to real-time message updates using RTDB
const subscribeToMessagesRTDB = (requestId, callback) => {
  console.log(`[firebase.js RTDB] subscribeToMessagesRTDB called for requestId: ${requestId}`);
  if (!requestId) {
    console.warn("[firebase.js RTDB] subscribeToMessagesRTDB: No requestId provided. Cannot subscribe.");
    return () => {}; 
  }
  const messagesPath = `messages/${requestId}`;
  // Listen for new messages being added. Order by createdAt and get the most recent ones.
  // Typically, for a live listener, you might listen for 'child_added' on messages added after a certain timestamp (last known message time)
  // Or, more simply, get the last N and let RTDB handle updates efficiently.
  const messagesQuery = rtdbQuery(databaseRef(rtdb, messagesPath), rtdbOrderByChild('createdAt'), rtdbLimitToLast(100));

  console.log(`[firebase.js RTDB] subscribeToMessagesRTDB: Setting up onValue listener for ${messagesPath}`);
  const listener = rtdbOnValue(messagesQuery, (snapshot) => {
    console.log(`[firebase.js RTDB] subscribeToMessagesRTDB: onValue triggered for ${requestId}. Exists: ${snapshot.exists()}`);
    const messages = [];
    if (snapshot.exists()) {
      snapshot.forEach((childSnapshot) => {
        const messageVal = childSnapshot.val();
        messages.push({
          id: childSnapshot.key,
          ...messageVal,
          timestamp: messageVal.timestamp || (messageVal.createdAt ? new Date(messageVal.createdAt).toISOString() : new Date().toISOString()),
          createdAt: messageVal.createdAt
        });
      });
    }
    console.log(`[firebase.js RTDB] subscribeToMessagesRTDB: Calling callback with ${messages.length} messages for ${requestId}`);
    callback(messages);
  }, (error) => {
    console.error("[firebase.js RTDB] Error in onValue listener for ${requestId}:", error);
  });

  return () => {
    console.log(`[firebase.js RTDB] Unsubscribing from RTDB messages for ${requestId}`);
    // To detach a listener from a query, you need to pass the event type ('value') and the listener function itself.
    const queryRef = rtdbQuery(databaseRef(rtdb, messagesPath), rtdbOrderByChild('createdAt'), rtdbLimitToLast(100));
    rtdbOff(queryRef, 'value', listener);
  };
};

// Function to fetch items from the for_supplier collection
const fetchForSupplierItems = async () => {
  try {
    const forSupplierRef = collection(db, "for_supplier");
    const querySnapshot = await getDocs(forSupplierRef);
    
    if (querySnapshot.empty) {
      return { success: true, items: [] };
    }
    
    const items = [];
    querySnapshot.forEach((doc) => {
      items.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    return { success: true, items };
  } catch (error) {
    console.error("Error fetching for_supplier items:", error);
    return { success: false, message: "Failed to fetch for_supplier items.", error };
  }
};

// Function to fetch tenders that a specific supplier is part of
const fetchSupplierBids = async (supplierId) => {
  try {
    // Validate input
    if (!supplierId) {
      console.error("Error: supplierId is required");
      return { success: false, message: "Supplier ID is required" };
    }
    
    const forSupplierRef = collection(db, "for_supplier");
    const querySnapshot = await getDocs(forSupplierRef);
    
    if (querySnapshot.empty) {
      return { success: true, items: [] };
    }
    
    const items = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Check if the who_is array exists and includes the supplierId
      if (data.who_is && Array.isArray(data.who_is) && data.who_is.includes(supplierId)) {
        items.push({
          id: doc.id,
          ...data
        });
      }
    });
    
    return { success: true, items };
  } catch (error) {
    console.error("Error fetching supplier bids:", error);
    return { success: false, message: "Failed to fetch supplier bids.", error };
  }
};

// Function to add a supplier's name to the who_is array of a for_supplier item
const addSupplierToTenderItem = async (itemId, supplierId) => {
  try {
    // Validate inputs
    if (!itemId) {
      console.error("Error: itemId is required");
      return { success: false, message: "Item ID is required" };
    }
    
    if (!supplierId) {
      console.error("Error: supplierId is required");
      return { success: false, message: "Supplier ID is required" };
    }
    
    // Get the document first to check if it exists and if who_is array exists
    const itemDoc = await getDoc(doc(db, "for_supplier", itemId));
    
    if (!itemDoc.exists()) {
      return { success: false, message: "Tender item not found" };
    }
    
    const itemData = itemDoc.data();
    
    // Initialize who_is array if it doesn't exist
    const whoIs = itemData.who_is || [];
    
    // Check if supplier is already in the array
    if (whoIs.includes(supplierId)) {
      return { success: true, message: "Supplier already added to this tender item" };
    }
    
    // Update the document
    const itemRef = doc(db, "for_supplier", itemId);
    await updateDoc(itemRef, {
      who_is: arrayUnion(supplierId) // Atomically add a new supplier to the 'who_is' array
    });
    
    return { success: true, message: "Supplier added to tender item successfully." };
  } catch (error) {
    console.error("Error adding supplier to tender item:", error);
    return { success: false, message: "Failed to add supplier to tender item.", error };
  }
};

// Function to toggle the status of a tender item (make it live/offline for suppliers)
const toggleTenderItemStatus = async (itemId, isLive) => {
  try {
    const itemRef = doc(db, "for_supplier", itemId);
    await updateDoc(itemRef, {
      status: isLive, // true = live/available for bidding, false = offline/unavailable
      updatedAt: serverTimestamp()
    });
    return { 
      success: true, 
      message: isLive ? "Tender item is now live and available for suppliers." : "Tender item is now offline and unavailable for suppliers."
    };
  } catch (error) {
    console.error("Error toggling tender item status:", error);
    return { 
      success: false, 
      message: "Failed to update tender item status.", 
      error 
    };
  }
};

// Function to fetch department-specific requests
const fetchDepartmentRequests = async (departmentName) => {
  try {
    console.log('Fetching requests for department:', departmentName);
    
    // Reference to the Campus Requests collection
    const requestsRef = collection(db, "Campus Requests");
    
    // First try with just the filter, without ordering (doesn't require index)
    let q = query(
      requestsRef,
      where("senderRoot", "==", departmentName)
    );
    
    try {
      const querySnapshot = await getDocs(q);
      
      // Transform the data
      const requests = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        requests.push({
          id: doc.id,
          ...data,
          // Convert Firestore timestamp to string for easier handling
          createdAt: data.createdAt ? data.createdAt.toDate().toISOString() : null,
          updatedAt: data.updatedAt ? data.updatedAt.toDate().toISOString() : null
        });
      });
      
      // Sort the results manually by createdAt in descending order
      requests.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
        return dateB - dateA; // Descending order
      });
      
      console.log(`Found ${requests.length} requests for department: ${departmentName}`);
      
      return {
        success: true,
        requests,
        indexMessage: "For better performance, please create the suggested index in Firebase console."
      };
    } catch (filterError) {
      console.error("Error with simple filter query:", filterError);
      throw filterError; // Re-throw to be caught by the outer catch
    }
  } catch (error) {
    console.error("Error fetching department requests:", error);
    
    // Check if it's an index error and provide helpful message
    const errorMessage = error.message || "";
    if (errorMessage.includes("requires an index")) {
      const indexUrl = errorMessage.match(/https:\/\/console\.firebase\.google\.com[^\s]+/);
      return {
        success: false,
        message: "Firebase index required. Please ask your administrator to create the required index.",
        indexUrl: indexUrl ? indexUrl[0] : null,
        error
      };
    }
    
    return {
      success: false,
      message: "Failed to fetch department requests",
      error
    };
  }
};

// Function to fetch campus requests for advertisements
const fetchCampusRequestsForAds = async () => {
  try {
    // Reference to the Campus Requests collection
    const requestsRef = collection(db, "Campus Requests");
    
    // Query for all campus requests
    const q = query(requestsRef);
    
    const querySnapshot = await getDocs(q);
    
    // Transform the data
    const requests = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      requests.push({
        id: doc.id,
        ...data,
        // Convert Firestore timestamp to string for easier handling
        createdAt: data.createdAt ? data.createdAt.toDate().toISOString() : null,
        updatedAt: data.updatedAt ? data.updatedAt.toDate().toISOString() : null,
        // Format for advertisement display
        title: data.itemName,
        category: 'Tenders',
        date: data.requestDate,
        amount: parseFloat(data.budgetEstimate) || 0,
        description: data.description || 'No description provided',
        imageUrl: data.imageUrls && data.imageUrls.length > 0 ? data.imageUrls[0] : 'https://via.placeholder.com/150',
        department: data.department || data.departmentName,
        quantity: data.quantity,
        status: data.status || 'pending'
      });
    });
    
    return {
      success: true,
      requests
    };
  } catch (error) {
    console.error("Error fetching campus requests for ads:", error);
    return {
      success: false,
      message: "Failed to fetch advertisements",
      error
    };
  }
};

// Function to submit interest in a tender
const submitTenderInterest = async (tenderId, supplierData) => {
  try {
    console.log('📝 Starting submission process for tender interest', { tenderId, supplierData });
    
    if (!tenderId) {
      console.warn('❌ Submission failed: No tender ID provided');
      return {
        success: false,
        message: 'Tender ID is required'
      };
    }

    if (!supplierData || !supplierData.supplierId) {
      console.warn('❌ Submission failed: No supplier ID provided', { supplierData });
      return {
        success: false,
        message: 'Supplier ID is required in supplierData'
      };
    }

    // Check supplier status
    console.log('🔍 Checking supplier status for ID:', supplierData.supplierId);
    const userRef = doc(db, "users", supplierData.supplierId);
    const userSnap = await getDoc(userRef);
    
    // Check if the supplier has already submitted interest for this tender
    console.log('🔍 Checking for existing submissions...');
    const existingSubmissionsRef = collection(db, "Supplier Advertisment Form");
    const existingSubmissionQuery = query(
      existingSubmissionsRef,
      where("tenderId", "==", tenderId),
      where("supplierId", "==", supplierData.supplierId)
    );
    
    const existingSubmissionSnapshot = await getDocs(existingSubmissionQuery);
    
    if (!existingSubmissionSnapshot.empty) {
      console.warn('⚠️ Duplicate submission detected', { 
        tenderId, 
        supplierId: supplierData.supplierId,
        count: existingSubmissionSnapshot.size 
      });
      return {
        success: false,
        message: 'You have already submitted interest for this advertisement.',
        isDuplicate: true
      };
    }

    if (!userSnap.exists()) {
      console.warn('❌ Submission failed: Supplier not found in database', { supplierId: supplierData.supplierId });
      return {
        success: false,
        message: 'Supplier not found. Please ensure you are logged in with a valid supplier account.'
      };
    }

    const userData = userSnap.data();
    console.log('ℹ️ Supplier status check:', { status: userData.status, username: userData.username });
    
    if (userData.status !== 'Active') {
      console.warn('❌ Submission blocked: Supplier status is not Active', { status: userData.status });
      return {
        success: false,
        message: 'Only active suppliers can submit interest. Please contact support for assistance.'
      };
    }

    // Create a reference to the Supplier Advertisment Form collection
    console.log('📋 Creating document in Supplier Advertisment Form collection');
    const applicationsRef = collection(db, "Supplier Advertisment Form");
    
    // Add the application document
    const applicationData = {
      tenderId,
      ...supplierData, // Contains supplierId, supplierName, contactPerson, etc.
      status: 'pending', // Application status, not supplier status
      createdAt: serverTimestamp()
    };
    
    console.log('💾 Saving application data to Firestore', { applicationData });
    const docRef = await addDoc(applicationsRef, applicationData);
    console.log('✅ Application submitted successfully with ID:', docRef.id);
    
    return {
      success: true,
      message: 'Interest submitted successfully',
      applicationId: docRef.id
    };
  } catch (error) {
    console.error('❌ Error submitting tender interest:', error);
    return {
      success: false,
      message: 'Failed to submit interest. Please try again later.',
      error: error.message // Provide a more specific error message if possible
    };
  }
};

// Function to update a stored item in the inventory
const updateStoredItem = async (itemId, itemData) => {
  try {
    if (!itemId) {
      return { success: false, message: 'Item ID is required' };
    }
    const itemRef = doc(db, 'Campus Requests', itemId);
    const docSnap = await getDoc(itemRef);
    if (!docSnap.exists()) {
      return { success: false, message: 'Request not found.' };
    }
    const currentData = docSnap.data();
    // Only allow update if status is not 'Approved'
    if (
      currentData.status &&
      typeof currentData.status === 'string' &&
      currentData.status.toLowerCase() === 'approved'
    ) {
      return { success: false, message: 'Cannot update an approved request.' };
    }
    // Build updateData, only include receivedDate if defined
    const updateData = {
      ...itemData,
      updatedAt: serverTimestamp(),
    };
    if (typeof itemData.receivedDate !== 'undefined') {
      updateData.receivedDate = itemData.receivedDate instanceof Date
        ? itemData.receivedDate.toISOString()
        : itemData.receivedDate;
    }
    await updateDoc(itemRef, updateData);
    const updatedDoc = await getDoc(itemRef);
    return {
      success: true,
      message: 'Item updated successfully',
      item: { id: itemId, ...updatedDoc.data() }
    };
  } catch (error) {
    console.error('Error updating stored item:', error);
    return { success: false, message: 'Failed to update item', error };
  }
};

// Function to update supplier request status
const updateSupplierRequestStatus = async (requestId, status) => {
  try {
    if (!requestId) {
      return { success: false, message: 'Request ID is required' };
    }

    const requestRef = doc(db, 'for_supplier', requestId);
    
    await updateDoc(requestRef, {
      status: status === 'accepted',
      updatedAt: serverTimestamp(),
      statusText: status
    });

    return { success: true, message: `Request ${status} successfully` };
  } catch (error) {
    console.error('Error updating supplier request status:', error);
    return { success: false, message: error.message };
  }
};

// Function to update campus request status
const updateCampusRequestStatus = async (requestId, status) => {
  try {
    if (!requestId) {
      return { success: false, message: 'Request ID is required' };
    }

    const requestRef = doc(db, 'Campus Requests', requestId);
    const docSnap = await getDoc(requestRef);
    if (!docSnap.exists()) {
      return { success: false, message: `Campus request with ID ${requestId} does not exist.` };
    }
    
    await updateDoc(requestRef, {
      status: status,
      updatedAt: serverTimestamp()
    });

    return { success: true, message: `Campus request status updated to ${status}` };
  } catch (error) {
    console.error('Error updating campus request status:', error);
    return { success: false, message: error.message };
  }
};

export { 
  app, 
  db, 
  rtdb, 
  auth, 
  storage, 
  authenticateUser,
  updateUserCredentials,
  submitPurchaseRequest,
  fetchPurchaseRequests,
  registerStoredItem,
  fetchStoredItems,
  checkItemAvailability,
  uploadImages,
  sendMessageRTDB,
  getMessagesRTDB,
  subscribeToMessagesRTDB,
  fetchForSupplierItems,
  fetchSupplierBids,
  addSupplierToTenderItem,
  toggleTenderItemStatus,
  fetchDepartmentRequests,
  fetchCampusRequestsForAds,
  submitTenderInterest,
  updateStoredItem,
  updateSupplierRequestStatus,
  updateCampusRequestStatus
};