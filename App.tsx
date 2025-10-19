import { useState, useEffect, useCallback } from "react"
import {
  View,
  Text,
  Button,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native"

import { useLLM, Message, LLAMA3_2_1B_SPINQUANT } from "react-native-executorch"

import { styles } from "./styles"

export default function App() {
  const [inputMessage, setInputMessage] = useState("")

  const llm = useLLM({ model: LLAMA3_2_1B_SPINQUANT })

  async function handleSendMessage() {
    if (!inputMessage.trim() || llm.isGenerating || !llm.isReady) return

    try {
      setInputMessage("")
      await llm.sendMessage(inputMessage.trim())
    } catch (error) {
      console.error("Error sending message:", error)
      Alert.alert("Unable to send message. Please try again.")
    }
  }

  const renderMessage = useCallback((message: Message, index: number) => {
    const isUser = message.role === "user"

    return (
      <View
        key={index}
        style={[
          styles.messageContainer,
          isUser ? styles.userMessage : styles.assistantMessage,
        ]}
      >
        <Text style={styles.messageRole}>{isUser ? "You" : "Assistant"}</Text>
        <Text style={[styles.messageText]}>{message.content}</Text>
      </View>
    )
  }, [])

  useEffect(() => {
    if (!llm.isReady) return

    llm.configure({
      chatConfig: {
        systemPrompt:
          "You are a helpful and supportive assistant. Always respond in English clearly and concisely.",
        contextWindowLength: 4096,
      },
    })
  }, [llm.isReady])

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      {!llm.isReady ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.progressText}>Loading Model</Text>

          <Text style={styles.loadingSubtext}>
            This may take a few minutes the first time...
          </Text>

          {llm.error && (
            <Text style={styles.loadingSubtext}>
              Error loading model: {String(llm.error)}
            </Text>
          )}

          <ActivityIndicator size="small" style={styles.loader} />
        </View>
      ) : (
        <>
          <ScrollView
            style={styles.messagesContainer}
            contentContainerStyle={styles.messagesContent}
            keyboardShouldPersistTaps="handled"
          >
            {llm.messageHistory.length === 0 ? (
              <Text style={styles.emptyState}>
                Hello! How can I help you today?
              </Text>
            ) : (
              llm.messageHistory.map((message, index) =>
                renderMessage(message, index)
              )
            )}

            {llm.isGenerating && (
              <View style={[styles.messageContainer, styles.assistantMessage]}>
                <Text style={styles.messageRole}>Assistant</Text>
                <Text style={[styles.messageText, styles.messageText]}>
                  {llm.response || "Processing..."}
                </Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.inputContainer}>
            <TextInput
              value={inputMessage}
              onChangeText={setInputMessage}
              placeholder="Type your message..."
              style={styles.textInput}
              multiline
              editable={!llm.isGenerating}
              returnKeyType="send"
              onSubmitEditing={handleSendMessage}
            />

            <View style={styles.buttonContainer}>
              <View style={styles.buttonWrapper}>
                <Button
                  title={llm.isGenerating ? "Generating..." : "Send"}
                  onPress={handleSendMessage}
                  disabled={
                    !inputMessage.trim() || llm.isGenerating || !llm.isReady
                  }
                />
              </View>
            </View>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  )
}
