import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { supabase } from "./src/lib/supabase";

type Language = {
  code: string;
  name: string;
  flag: string;
};

type Message = {
  id: string;
  text: string;
  translated: string;
  sender: "me" | "them";
  time: string;
};

const languages: Language[] = [
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "lo", name: "Lao", flag: "🇱🇦" },
  { code: "th", name: "Thai", flag: "🇹🇭" },
  { code: "ja", name: "Japanese", flag: "🇯🇵" },
  { code: "ko", name: "Korean", flag: "🇰🇷" },
  { code: "zh", name: "Chinese", flag: "🇨🇳" },
  { code: "fr", name: "French", flag: "🇫🇷" },
  { code: "es", name: "Spanish", flag: "🇪🇸" },
];

const demoMessages: Message[] = [
  {
    id: "1",
    text: "Hello! How was your trip?",
    translated: "ສະບາຍດີ! ການທ່ອງທ່ຽວຂອງເຈົ້າເປັນແນວໃດ?",
    sender: "them",
    time: "10:24",
  },
  {
    id: "2",
    text: "Amazing. The mountains were beautiful!",
    translated: "ສົມບູນ. ພູເຂົາງົດງາມຫຼາຍ!",
    sender: "me",
    time: "10:25",
  },
  {
    id: "3",
    text: "That sounds wonderful. Send me photos!",
    translated: "ເບິ່ງຄືວ່າໂອ້! ສົ່ງຮູບໃຫ້ຂ້ອຍ!",
    sender: "them",
    time: "10:27",
  },
];

function appTranslate(text: string, targetCode: string) {
  const normalized = text.toLowerCase();
  const samples: Record<string, Record<string, string>> = {
    lo: {
      hello: "ສະບາຍດີ",
      "thank you": "ຂອບໃຈ",
      "how are you": "ສະບາຍດີບໍ",
      "see you later": "ໄປພົບກັນອີກ",
    },
    en: {
      สวัสดี: "Hello",
      ขอบคุณ: "Thank you",
      ສະບາຍດີ: "Hello",
    },
  };

  return samples[targetCode]?.[normalized] ?? text;
}

export default function App() {
  const [language, setLanguage] = useState<Language>(languages[1]);
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(demoMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("polychat-language").then((saved) => {
      if (saved) {
        const found = languages.find((item) => item.code === saved);
        if (found) setLanguage(found);
      }
    });
  }, []);

  const chatSubtitle = useMemo(
    () => `Translated to ${language.name}`,
    [language.name],
  );

  const selectLanguage = async (next: Language) => {
    setLanguage(next);
    setLanguagePickerOpen(false);
    await AsyncStorage.setItem("polychat-language", next.code);
  };

  const sendMessage = async () => {
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    const time = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    let translated = appTranslate(text, language.code);

    try {
      if (supabase) {
        const { data, error } = await supabase.functions.invoke("translate", {
          body: { text, target: language.code },
        });
        if (!error && data?.translatedText) translated = data.translatedText;
      }
    } catch {
      // Demo translation remains available if Supabase is not configured.
    }

    setMessages((current) => [
      ...current,
      { id: `${Date.now()}`, text, translated, sender: "me", time },
    ]);
    setDraft("");
    setSending(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <LinearGradient colors={["#173A3A", "#102B2B"]} style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable style={styles.backButton} accessibilityLabel="Go back">
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>NK</Text>
            </View>
            <View style={styles.onlineDot} />
          </View>
          <View style={styles.profileText}>
            <Text style={styles.name}>Nina Kim</Text>
            <Text style={styles.subtitle}>{chatSubtitle}</Text>
          </View>
          <Pressable
            style={styles.languageButton}
            onPress={() => setLanguagePickerOpen(true)}
            accessibilityLabel="Change receiving language"
          >
            <Text style={styles.languageFlag}>{language.flag}</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <LinearGradient
          colors={["#F7FAF8", "#EDF3EF"]}
          style={styles.messageArea}
        >
          <View style={styles.datePill}>
            <Text style={styles.dateText}>TODAY</Text>
          </View>
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.messageRow,
                  item.sender === "me"
                    ? styles.messageRowMine
                    : styles.messageRowTheirs,
                ]}
              >
                {item.sender === "them" && (
                  <View style={styles.smallAvatar}>
                    <Text style={styles.smallAvatarText}>NK</Text>
                  </View>
                )}
                <View
                  style={[
                    styles.bubble,
                    item.sender === "me"
                      ? styles.bubbleMine
                      : styles.bubbleTheirs,
                  ]}
                >
                  <Text
                    style={[
                      styles.originalText,
                      item.sender === "me" && styles.originalTextMine,
                    ]}
                  >
                    {item.text}
                  </Text>
                  <View
                    style={[
                      styles.translationDivider,
                      item.sender === "me" && styles.translationDividerMine,
                    ]}
                  />
                  <Text
                    style={[
                      styles.translatedText,
                      item.sender === "me" && styles.translatedTextMine,
                    ]}
                  >
                    {item.translated}
                  </Text>
                  <View style={styles.messageMeta}>
                    <Text
                      style={[
                        styles.timeText,
                        item.sender === "me" && styles.timeTextMine,
                      ]}
                    >
                      {item.time}
                    </Text>
                    {item.sender === "me" && (
                      <Text style={styles.checkText}> ✓✓</Text>
                    )}
                  </View>
                </View>
              </View>
            )}
          />
        </LinearGradient>

        <View style={styles.composerWrap}>
          <View style={styles.composer}>
            <Pressable
              style={styles.attachButton}
              accessibilityLabel="Attach file"
            >
              <Text style={styles.attachText}>＋</Text>
            </Pressable>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Write a message..."
              placeholderTextColor="#91A09A"
              style={styles.input}
              multiline
              maxLength={2000}
              onSubmitEditing={sendMessage}
              blurOnSubmit={false}
            />
            <Pressable
              style={[
                styles.sendButton,
                (!draft.trim() || sending) && styles.sendButtonDisabled,
              ]}
              onPress={sendMessage}
              accessibilityLabel="Send message"
              disabled={!draft.trim() || sending}
            >
              <Text style={styles.sendText}>➤</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Modal
        visible={languagePickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguagePickerOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setLanguagePickerOpen(false)}
        >
          <Pressable style={styles.languageSheet} onPress={() => undefined}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Translate messages to</Text>
            {languages.map((item) => (
              <Pressable
                key={item.code}
                style={[
                  styles.languageOption,
                  item.code === language.code && styles.languageOptionActive,
                ]}
                onPress={() => selectLanguage(item)}
              >
                <Text style={styles.optionFlag}>{item.flag}</Text>
                <Text style={styles.optionName}>{item.name}</Text>
                {item.code === language.code && (
                  <Text style={styles.optionCheck}>✓</Text>
                )}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#173A3A" },
  header: {
    height: 96,
    paddingHorizontal: 16,
    justifyContent: "flex-end",
    paddingBottom: 14,
  },
  headerTop: { flexDirection: "row", alignItems: "center" },
  backButton: { width: 28, height: 44, justifyContent: "center" },
  backText: { color: "#FFFFFF", fontSize: 36, lineHeight: 36, marginTop: -4 },
  avatarWrap: { position: "relative", marginRight: 10 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#D4E2D8",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#173A3A", fontSize: 14, fontWeight: "800" },
  onlineDot: {
    position: "absolute",
    right: 0,
    bottom: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#69C889",
    borderWidth: 2,
    borderColor: "#173A3A",
  },
  profileText: { flex: 1 },
  name: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  subtitle: { color: "#BFD1CB", fontSize: 12, marginTop: 3 },
  languageButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  languageFlag: { fontSize: 20 },
  body: { flex: 1 },
  messageArea: { flex: 1 },
  datePill: {
    alignSelf: "center",
    marginTop: 12,
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    zIndex: 2,
  },
  dateText: {
    color: "#7D8C86",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  messageList: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 18 },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 10,
  },
  messageRowMine: { justifyContent: "flex-end" },
  messageRowTheirs: { justifyContent: "flex-start" },
  smallAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#D4E2D8",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 7,
    marginBottom: 2,
  },
  smallAvatarText: { color: "#173A3A", fontSize: 8, fontWeight: "800" },
  bubble: {
    maxWidth: "78%",
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 7,
  },
  bubbleMine: { backgroundColor: "#1D514B", borderBottomRightRadius: 5 },
  bubbleTheirs: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 5,
    shadowColor: "#183F38",
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  originalText: { color: "#6F7E78", fontSize: 13, lineHeight: 18 },
  originalTextMine: { color: "#D6E7E1" },
  translatedText: {
    color: "#173A3A",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  translatedTextMine: { color: "#FFFFFF" },
  translationDivider: {
    height: 1,
    backgroundColor: "#E5ECE8",
    marginVertical: 7,
  },
  translationDividerMine: { backgroundColor: "rgba(255,255,255,0.18)" },
  messageMeta: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 3,
  },
  timeText: { color: "#A0ABA6", fontSize: 9 },
  timeTextMine: { color: "#BFD1CB" },
  checkText: { color: "#88D7B1", fontSize: 9, marginLeft: 2 },
  composerWrap: {
    backgroundColor: "#EDF3EF",
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 8 : 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(20,58,50,0.06)",
  },
  composer: {
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 7,
    paddingVertical: 6,
  },
  attachButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#EEF3F0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 4,
  },
  attachText: { color: "#587068", fontSize: 24, lineHeight: 24 },
  input: {
    flex: 1,
    minHeight: 38,
    maxHeight: 100,
    paddingHorizontal: 8,
    paddingTop: 9,
    paddingBottom: 8,
    color: "#173A3A",
    fontSize: 15,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#E69A6B",
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: { backgroundColor: "#DCE5E1" },
  sendText: { color: "#FFFFFF", fontSize: 16, marginLeft: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(10,28,25,0.42)",
    justifyContent: "flex-end",
  },
  languageSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingBottom: 32,
    paddingTop: 10,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD7D2",
    alignSelf: "center",
    marginBottom: 14,
  },
  sheetTitle: {
    color: "#173A3A",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 10,
  },
  languageOption: {
    height: 52,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    marginTop: 4,
  },
  languageOptionActive: { backgroundColor: "#EEF5F1" },
  optionFlag: { fontSize: 20, marginRight: 12 },
  optionName: { flex: 1, color: "#173A3A", fontSize: 16, fontWeight: "600" },
  optionCheck: { color: "#1D514B", fontSize: 18, fontWeight: "800" },
});
