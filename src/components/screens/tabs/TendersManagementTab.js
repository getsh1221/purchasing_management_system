import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Button, FAB } from 'react-native-paper';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../../config/firebase';
import Typography from '../../ui/Typography';
import Card from '../../ui/Card';
import CreateTenderModal from '../modals/CreateTenderModal';

const TendersManagementTab = ({ theme }) => {
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const tendersRef = collection(db, 'tenders');
    const q = query(tendersRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tendersList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
      }));
      setTenders(tendersList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const renderTenderCard = (tender) => (
    <Card key={tender.id} style={styles.tenderCard}>
      <View style={styles.tenderHeader}>
        <Typography variant="h3">{tender.title}</Typography>
        <Typography
          variant="caption"
          style={{
            backgroundColor: tender.status === 'Open' ? theme.colors.success : theme.colors.error,
            color: 'white',
            padding: 5,
            borderRadius: 4,
          }}
        >
          {tender.status}
        </Typography>
      </View>
      <Typography variant="body" style={styles.description}>{tender.description}</Typography>
      <View style={styles.tenderDetails}>
        <Typography variant="caption">Budget: {tender.budget} ETB</Typography>
        <Typography variant="caption">Deadline: {tender.deadline}</Typography>
      </View>
    </Card>
  );

  return (
    <View style={styles.tabContent}>
      
      <View style={styles.tabHeader}>
        <Typography variant="h2">Tenders Management</Typography>
      </View>
      
      <ScrollView style={styles.tendersList}>
        {loading ? (
          <Card style={styles.messageCard}>
            <Typography>Loading tenders...</Typography>
          </Card>
        ) : tenders.length === 0 ? (
          <Card style={styles.messageCard}>
            <Typography>No tenders available. Create one using the button below.</Typography>
          </Card>
        ) : (
          tenders.map(renderTenderCard)
        )}
      </ScrollView>

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => setModalVisible(true)}
        color="white"
      />

      <CreateTenderModal
        visible={modalVisible}
        onDismiss={() => setModalVisible(false)}
        theme={theme}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  tabContent: {
    flex: 1,
    padding: 15,
  },
  tabHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  tendersList: {
    flex: 1,
  },
  tenderCard: {
    marginBottom: 15,
    padding: 15,
  },
  tenderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  description: {
    marginBottom: 10,
  },
  tenderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  messageCard: {
    padding: 20,
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default TendersManagementTab;
