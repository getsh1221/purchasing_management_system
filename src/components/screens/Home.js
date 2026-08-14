import React, { useRef, useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  Animated, 
  Dimensions, 
  StatusBar, 
  ImageBackground,
  SafeAreaView,
  ActivityIndicator
} from 'react-native';
import AdvertisementsScreen from './AdvertisementsScreen';
import { useTheme } from '../../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '../../config/firebase';
// LinearGradient removed due to dependency issues

const { width, height } = Dimensions.get('window');

const Home = () => {
  const { theme } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  
  const [stats, setStats] = useState([
    { id: '1', title: 'Active Tenders', value: '0', icon: 'file-tray-full', color: '#4CAF50' },
    { id: '2', title: 'Registered Suppliers', value: '0', icon: 'business', color: '#2196F3' },
    { id: '3', title: 'Pending Approvals', value: '0', icon: 'hourglass', color: '#FF9800' },
  ]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Animate elements when component mounts
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      })
    ]).start();

    // Fetch dashboard data
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch active tenders
      const tendersRef = collection(db, "Campus Requests");
      const activeTendersQuery = query(tendersRef, where("status", "==", "live"));
      const activeTendersSnapshot = await getDocs(activeTendersQuery);
      const activeTendersCount = activeTendersSnapshot.size;

      // Fetch registered suppliers
      const suppliersRef = collection(db, "users");
      const suppliersQuery = query(suppliersRef, where("role", "==", "supplier"));
      const suppliersSnapshot = await getDocs(suppliersQuery);
      const suppliersCount = suppliersSnapshot.size;

      // Fetch pending approvals
      const pendingRequestsQuery = query(tendersRef, where("status", "==", "pending"));
      const pendingRequestsSnapshot = await getDocs(pendingRequestsQuery);
      const pendingApprovalsCount = pendingRequestsSnapshot.size;

      // Update stats with real data
      setStats([
        { id: '1', title: 'Active Tenders', value: activeTendersCount.toString(), icon: 'file-tray-full', color: '#4CAF50' },
        { id: '2', title: 'Registered Suppliers', value: suppliersCount.toString(), icon: 'business', color: '#2196F3' },
        { id: '3', title: 'Pending Approvals', value: pendingApprovalsCount.toString(), icon: 'hourglass', color: '#FF9800' },
      ]);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Quick access items for procurement system
  const quickAccessItems = [
    { id: '1', title: 'Tenders', icon: 'document-text', color: '#4CAF50' },
    { id: '2', title: 'Suppliers', icon: 'people', color: '#2196F3' },
    { id: '3', title: 'Inventory', icon: 'cube', color: '#FF9800' },
    { id: '4', title: 'Reports', icon: 'bar-chart', color: '#9C27B0' },
  ];
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section with Gradient Overlay */}
        <View style={styles.heroContainer}>
          <ImageBackground 
            source={require('../../../assets/logo.png')} 
            style={styles.heroBg}
            resizeMode="contain"
            imageStyle={styles.heroBgImage}
          >
            <View style={[styles.heroGradient, { backgroundColor: theme.colors.primary }]}>
              <View style={styles.heroContent}>
                <Animated.View style={{
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }]
                }}>
                  <Image 
                    source={require('../../../assets/logo.png')} 
                    style={styles.logo} 
                    resizeMode="contain"
                  />
                </Animated.View>
                
                <Animated.View style={{
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
                }}>
                  <Text style={styles.heroTitle}>Woldia University</Text>
                  <Text style={styles.heroSubtitle}>Procurement Management System</Text>
                  <Text style={styles.heroDescription}>
                    Streamlining the procurement process with efficiency and transparency
                  </Text>
                </Animated.View>
              </View>
            </View>
          </ImageBackground>
        </View>

        {/* Quick Access Section */}
        <View style={[styles.sectionContainer, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Quick Access
            </Text>
            <TouchableOpacity>
              <Text style={[styles.seeAllText, { color: theme.colors.primary }]}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.quickAccessGrid}>
            {quickAccessItems.map((item) => (
              <TouchableOpacity 
                key={item.id} 
                style={[styles.quickAccessItem, { backgroundColor: theme.colors.background }]}
              >
                <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
                  <Ionicons name={item.icon} size={28} color={item.color} />
                </View>
                <Text style={[styles.quickAccessText, { color: theme.colors.text }]}>{item.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Stats Dashboard */}
        <View style={[styles.sectionContainer, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Dashboard Overview
            </Text>
            <TouchableOpacity onPress={fetchDashboardData}>
              <Ionicons name="refresh" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.statsContainer}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
              </View>
            ) : (
              stats.map((stat) => (
                <View 
                  key={stat.id} 
                  style={[styles.statCard, { backgroundColor: theme.colors.background }]}
                >
                  <View style={[styles.statIconContainer, { backgroundColor: stat.color + '20' }]}>
                    <Ionicons name={stat.icon} size={24} color={stat.color} />
                  </View>
                  <Text style={[styles.statValue, { color: theme.colors.text }]}>{stat.value}</Text>
                  <Text style={[styles.statTitle, { color: theme.colors.textSecondary }]}>{stat.title}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Recent Advertisements Section */}
        <View style={[styles.sectionContainer, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Recent Advertisements
            </Text>
            <TouchableOpacity>
              <Text style={[styles.seeAllText, { color: theme.colors.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.advertisementsContainer}>
            <AdvertisementsScreen />
          </View>
        </View>
      </ScrollView>
      
      {/* Floating Action Button */}
      {/* <TouchableOpacity 
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={24} color="#FFFFFF" />
      </TouchableOpacity> */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  heroContainer: {
    height: height * 0.35,
    overflow: 'hidden',
  },
  heroBg: {
    width: '100%',
    height: '100%',
  },
  heroBgImage: {
    opacity: 0.2,
  },
  heroGradient: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  heroContent: {
    alignItems: 'center',
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 15,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 5,
  },
  heroDescription: {
    fontSize: 14,
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 10,
    opacity: 0.9,
  },
  sectionContainer: {
    margin: 15,
    marginBottom: 0,
    borderRadius: 15,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  seeAllText: {
    fontSize: 14,
  },
  quickAccessGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickAccessItem: {
    width: '48%',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  quickAccessText: {
    fontSize: 14,
    fontWeight: '500',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  statIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statTitle: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 5,
  },
  advertisementsContainer: {
    marginTop: 5,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
});

export default Home;