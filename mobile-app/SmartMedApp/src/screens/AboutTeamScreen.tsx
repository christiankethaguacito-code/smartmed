import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import {FadeInView, SlideInView, ScaleInView} from '../components/AnimatedViews';

const {width} = Dimensions.get('window');

// Team member images
const teamImages = {
  adviser: require('../assets/team/Sir Jim Boy U. Daproza.png'),
  researchers: {
    ana: require('../assets/team/Ana Andrea A. Moreno.jpg'),
    carl: require('../assets/team/Carl Khen Toñacao.jpg'),
    carlo: require('../assets/team/Carlo Andrei A. Caluya.jpg'),
    gabriel: require('../assets/team/Gabriel Paradero.jpg'),
    kristner: require('../assets/team/Kristner Kylle S. Cuaycong.jpg'),
    princess: require('../assets/team/Lil Princess D. Lagat.jpg'),
    almerah: require('../assets/team/Princess Almerah S. Tahir.jpg'),
    samara: require('../assets/team/Samara Franzien D. Tabacon.jpg'),
    sunshine: require('../assets/team/Sunshine L. Nerio.jpg'),
    zawerah: require('../assets/team/Zawerah Kate T. Gumbila.jpg'),
    zyrell: require('../assets/team/zyrell james r. saranillo.jpg'),
  },
};

interface TeamMember {
  name: string;
  role: string;
  image: any;
  contribution?: string;
}

const adviser: TeamMember = {
  name: 'Sir Jim Boy U. Daproza',
  role: 'Research Adviser',
  image: teamImages.adviser,
  contribution: 'Provided guidance, mentorship, and technical expertise throughout the research and development of the SmartMed Dispenser project.',
};

const researchers: TeamMember[] = [
  {
    name: 'Ana Andrea A. Moreno',
    role: 'Researcher',
    image: teamImages.researchers.ana,
    contribution: 'Hardware design and 3D printing integration',
  },
  {
    name: 'Carl Khen Toñacao',
    role: 'Researcher',
    image: teamImages.researchers.carl,
    contribution: 'Mobile app UI/UX design and user testing',
  },
  {
    name: 'Carlo Andrei A. Caluya',
    role: 'Researcher',
    image: teamImages.researchers.carlo,
    contribution: 'ESP32 firmware development and hardware integration',
  },
  {
    name: 'Gabriel Paradero',
    role: 'Researcher',
    image: teamImages.researchers.gabriel,
    contribution: 'System architecture and software design',
  },
  {
    name: 'Kristner Kylle S. Cuaycong',
    role: 'Researcher',
    image: teamImages.researchers.kristner,
    contribution: 'Documentation and research methodology',
  },
  {
    name: 'Lil Princess D. Lagat',
    role: 'Researcher',
    image: teamImages.researchers.princess,
    contribution: 'User research and requirements analysis',
  },
  {
    name: 'Princess Almerah S. Tahir',
    role: 'Researcher',
    image: teamImages.researchers.almerah,
    contribution: 'Quality assurance and testing',
  },
  {
    name: 'Samara Franzien D. Tabacon',
    role: 'Researcher',
    image: teamImages.researchers.samara,
    contribution: 'Data analysis and presentation',
  },
  {
    name: 'Sunshine L. Nerio',
    role: 'Researcher',
    image: teamImages.researchers.sunshine,
    contribution: 'Mobile app development and integration',
  },
  {
    name: 'Zawerah Kate T. Gumbila',
    role: 'Researcher',
    image: teamImages.researchers.zawerah,
    contribution: 'Project management and coordination',
  },
  {
    name: 'Zyrell James R. Saranillo',
    role: 'Researcher',
    image: teamImages.researchers.zyrell,
    contribution: 'Hardware testing and calibration',
  },
];

const AboutTeamScreen = ({navigation}: any) => {
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const openMemberModal = (member: TeamMember) => {
    setSelectedMember(member);
    setModalVisible(true);
  };

  const renderMemberCard = (member: TeamMember, index: number, isAdviser: boolean = false) => (
    <TouchableOpacity
      key={member.name}
      style={[styles.memberCard, isAdviser && styles.adviserCard]}
      onPress={() => openMemberModal(member)}
      activeOpacity={0.8}>
      <Image source={member.image} style={[styles.memberImage, isAdviser && styles.adviserImage]} />
      <View style={styles.memberInfo}>
        <Text style={[styles.memberName, isAdviser && styles.adviserName]} numberOfLines={2}>
          {member.name}
        </Text>
        <Text style={[styles.memberRole, isAdviser && styles.adviserRole]}>
          {member.role}
        </Text>
      </View>
      <Icon name="info" size={20} color="#007AFF" style={styles.infoIcon} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Icon name="groups" size={36} color="#fff" />
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Research Team</Text>
            <Text style={styles.headerSubtitle}>Meet the minds behind SmartMed</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Research Overview */}
        <FadeInView>
          <View style={styles.researchSection}>
            <LinearGradient
              colors={['#11998e', '#38ef7d']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={styles.researchCard}>
              <Icon name="science" size={32} color="#fff" />
              <Text style={styles.researchTitle}>SmartMed Dispenser</Text>
              <Text style={styles.researchSubtitle}>
                IoT-Based Automated Medication Dispenser with Mobile App Integration
              </Text>
            </LinearGradient>
            
            <View style={styles.abstractCard}>
              <Text style={styles.abstractTitle}>
                <Icon name="description" size={18} color="#667eea" /> About the Research
              </Text>
              <Text style={styles.abstractText}>
                The SmartMed Dispenser is an innovative IoT-based solution designed to help patients manage their medication schedules effectively. 
                The system combines an ESP32-powered hardware dispenser with a React Native mobile application, enabling users to set medication 
                schedules, receive timely reminders, and automatically dispense the correct medication at the right time.
              </Text>
              <Text style={styles.abstractText}>
                Key features include WiFi connectivity for remote monitoring, customizable alarm patterns, battery-powered operation, and a 
                user-friendly mobile interface. This research aims to improve medication adherence and reduce the risk of missed or incorrect doses, 
                particularly for elderly patients and those with chronic conditions.
              </Text>
            </View>

            <View style={styles.featuresCard}>
              <Text style={styles.featuresTitle}>
                <Icon name="stars" size={18} color="#f59e0b" /> Key Features
              </Text>
              <View style={styles.featuresList}>
                <View style={styles.featureItem}>
                  <Icon name="schedule" size={20} color="#667eea" />
                  <Text style={styles.featureText}>Automated medication scheduling</Text>
                </View>
                <View style={styles.featureItem}>
                  <Icon name="notifications-active" size={20} color="#667eea" />
                  <Text style={styles.featureText}>Customizable alarm reminders</Text>
                </View>
                <View style={styles.featureItem}>
                  <Icon name="wifi" size={20} color="#667eea" />
                  <Text style={styles.featureText}>WiFi-enabled remote control</Text>
                </View>
                <View style={styles.featureItem}>
                  <Icon name="smartphone" size={20} color="#667eea" />
                  <Text style={styles.featureText}>Mobile app integration</Text>
                </View>
                <View style={styles.featureItem}>
                  <Icon name="battery-full" size={20} color="#667eea" />
                  <Text style={styles.featureText}>Battery-powered portability</Text>
                </View>
                <View style={styles.featureItem}>
                  <Icon name="precision-manufacturing" size={20} color="#667eea" />
                  <Text style={styles.featureText}>Servo-controlled dispensing</Text>
                </View>
              </View>
            </View>
          </View>
        </FadeInView>

        {/* Adviser Section */}
        <SlideInView from="top">
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name="school" size={24} color="#667eea" />
              <Text style={styles.sectionTitle}>Research Adviser</Text>
            </View>
            {renderMemberCard(adviser, 0, true)}
          </View>
        </SlideInView>

        {/* Researchers Section */}
        <SlideInView from="bottom">
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name="engineering" size={24} color="#764ba2" />
              <Text style={styles.sectionTitle}>Research Team Members</Text>
            </View>
            <View style={styles.researchersGrid}>
              {researchers.map((member, index) => renderMemberCard(member, index))}
            </View>
          </View>
        </SlideInView>

        {/* Acknowledgment */}
        <FadeInView>
          <View style={styles.acknowledgmentCard}>
            <Icon name="favorite" size={28} color="#e91e63" />
            <Text style={styles.acknowledgmentTitle}>Acknowledgments</Text>
            <Text style={styles.acknowledgmentText}>
              We extend our sincere gratitude to our adviser, families, and friends for their 
              unwavering support throughout this research journey. Special thanks to our institution 
              for providing the resources and environment conducive to innovation.
            </Text>
          </View>
        </FadeInView>

        <View style={{height: 30}} />
      </ScrollView>

      {/* Member Detail Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedMember && (
              <>
                <TouchableOpacity
                  style={styles.modalClose}
                  onPress={() => setModalVisible(false)}>
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
                <Image source={selectedMember.image} style={styles.modalImage} />
                <Text style={styles.modalName}>{selectedMember.name}</Text>
                <View style={styles.modalRoleBadge}>
                  <Text style={styles.modalRole}>{selectedMember.role}</Text>
                </View>
                {selectedMember.contribution && (
                  <View style={styles.modalContribution}>
                    <Icon name="work" size={18} color="#667eea" />
                    <Text style={styles.modalContributionText}>
                      {selectedMember.contribution}
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    zIndex: 10,
    padding: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginLeft: 40,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginTop: 4,
  },
  scrollContainer: {
    flex: 1,
  },
  researchSection: {
    padding: 16,
  },
  researchCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  researchTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
    marginTop: 12,
    textAlign: 'center',
  },
  researchSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  abstractCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  abstractTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  abstractText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 22,
    marginBottom: 12,
    textAlign: 'justify',
  },
  featuresCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  featuresList: {
    gap: 10,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#555',
  },
  section: {
    backgroundColor: '#fff',
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginBottom: 10,
  },
  adviserCard: {
    backgroundColor: '#f0f4ff',
    borderWidth: 2,
    borderColor: '#667eea',
  },
  memberImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ddd',
  },
  adviserImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 3,
    borderColor: '#667eea',
  },
  memberInfo: {
    flex: 1,
    marginLeft: 14,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  adviserName: {
    fontSize: 17,
    color: '#667eea',
  },
  memberRole: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  adviserRole: {
    fontSize: 13,
    color: '#764ba2',
    fontWeight: '500',
  },
  infoIcon: {
    marginLeft: 8,
  },
  researchersGrid: {
    gap: 0,
  },
  acknowledgmentCard: {
    backgroundColor: '#fff5f7',
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  acknowledgmentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e91e63',
    marginTop: 10,
    marginBottom: 12,
  },
  acknowledgmentText: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
    lineHeight: 22,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: width - 40,
    alignItems: 'center',
    maxWidth: 360,
  },
  modalClose: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 8,
    zIndex: 10,
  },
  modalImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#ddd',
    marginBottom: 16,
    borderWidth: 4,
    borderColor: '#667eea',
  },
  modalName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalRoleBadge: {
    backgroundColor: '#667eea',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  modalRole: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  modalContribution: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#f8f9fa',
    padding: 14,
    borderRadius: 12,
    width: '100%',
  },
  modalContributionText: {
    flex: 1,
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },
});

export default AboutTeamScreen;
