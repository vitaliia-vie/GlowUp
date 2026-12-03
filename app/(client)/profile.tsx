import AvatarEditor from "@/components/AvatarEditor";
import BackButton from "@/components/BackButton";
import { colors } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { getMasterProfile } from "@/services/mastersApi";
import { updateProfile } from "@/services/profileApi";
import { UserProfile } from "@/types";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function ClientProfileScreen() {
  const { profile, setProfile } = useAuth();
  const router = useRouter();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [preferences, setPreferences] = useState(profile?.preferences ?? "");
  const [favoriteMasters, setFavoriteMasters] = useState<UserProfile[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const ids = profile?.favoriteMasterIds ?? [];
    Promise.all(ids.map((id) => getMasterProfile(id)))
      .then((masters) => {
        if (active) setFavoriteMasters(masters.filter((m): m is UserProfile => !!m));
      })
      .catch(() => {
        if (active) setFavoriteMasters([]);
      });
    return () => { active = false; };
  }, [profile?.favoriteMasterIds]);

  const handleSave = async () => {
    if (!profile) return;
    if (!displayName.trim()) {
      Alert.alert("Missing field", "Please enter your first and last name.");
      return;
    }
    setIsSaving(true);
    const data = {
      displayName: displayName.trim(),
      phone: phone.trim(),
      city: city.trim(),
      preferences: preferences.trim(),
    };
    try {
      await updateProfile(profile.uid, data);
      setProfile({ ...profile, ...data });
      Alert.alert("Saved", "Your profile has been updated.");
    } catch (error: any) {
      Alert.alert("Error", error.message ?? "Failed to save profile.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <BackButton fallbackHref="/(client)" />
      <Text style={styles.header}>My profile</Text>
      <View style={styles.avatarSection}><AvatarEditor displayName={displayName} /></View>

      <View style={styles.form}>
        <Text style={styles.label}>Full name</Text>
        <TextInput style={styles.input} value={displayName} onChangeText={setDisplayName} placeholder="First and last name" placeholderTextColor={colors.textSecondary} />
        <Text style={styles.label}>Phone</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="+47 000 00 000" placeholderTextColor={colors.textSecondary} keyboardType="phone-pad" />
        <Text style={styles.label}>Email</Text>
        <Text style={styles.email}>{profile?.email}</Text>
        <Text style={styles.label}>City</Text>
        <TextInput style={styles.input} value={city} onChangeText={setCity} placeholder="Your city" placeholderTextColor={colors.textSecondary} />
        <Text style={styles.label}>Preferences</Text>
        <TextInput style={[styles.input, styles.multiline]} value={preferences} onChangeText={setPreferences} placeholder="Favorite treatments, preferences or notes for your appointments" placeholderTextColor={colors.textSecondary} multiline textAlignVertical="top" />
      </View>

      <View style={styles.favoritesSection}>
        <Text style={styles.sectionTitle}>Favorite masters</Text>
        {favoriteMasters.length === 0 ? (
          <Text style={styles.muted}>You haven't added any masters to your favorites yet.</Text>
        ) : favoriteMasters.map((master) => (
          <TouchableOpacity key={master.uid} style={styles.favoriteRow} onPress={() => router.push(`/(client)/master/${master.uid}`)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.favoriteName}>{master.displayName}</Text>
              <Text style={styles.muted}>{master.specialization || master.city || "Beauty professional"}</Text>
            </View>
            <Text style={styles.openText}>View profile ›</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={[styles.saveButton, isSaving && { opacity: 0.6 }]} onPress={handleSave} disabled={isSaving}>
        <Text style={styles.saveButtonText}>{isSaving ? "Saving..." : "Save profile"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20, paddingTop: 60 },
  header: { fontSize: 24, fontWeight: "700", color: colors.textPrimary },
  avatarSection: { alignItems: "center", paddingVertical: 24 },
  form: { backgroundColor: colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.border, gap: 4 },
  label: { fontSize: 13, fontWeight: "600", color: colors.textSecondary, marginTop: 8 },
  input: { backgroundColor: colors.background, borderRadius: 10, padding: 12, marginTop: 4, marginBottom: 4, borderWidth: 1, borderColor: colors.border, color: colors.textPrimary, fontSize: 15 },
  multiline: { minHeight: 104, textAlignVertical: "top" },
  email: { color: colors.textSecondary, fontSize: 15, marginTop: 6 },
  favoritesSection: { marginTop: 20, backgroundColor: colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.border, gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: colors.textPrimary },
  favoriteRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border, gap: 12 },
  favoriteName: { fontSize: 15, fontWeight: "600", color: colors.textPrimary },
  muted: { color: colors.textSecondary, fontSize: 13, marginTop: 3 },
  openText: { color: colors.accent, fontWeight: "600", fontSize: 12 },
  saveButton: { backgroundColor: colors.accent, borderRadius: 12, padding: 16, alignItems: "center", marginTop: 24 },
  saveButtonText: { color: colors.accentText, fontWeight: "600", fontSize: 16 },
});
