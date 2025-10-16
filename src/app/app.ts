import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('Ensina');

  // Mocked state for the chat UI
  messages: Array<{ role: 'user' | 'assistant'; content: string; time?: string }> = [];
  newMessage = '';
  isTyping = false;
  isGenerating = false;

  // Send the current message (user) and simulate an assistant reply
  sendMessage() {
    const text = (this.newMessage || '').trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString();
    this.messages.push({ role: 'user', content: text, time: now });
    this.newMessage = '';
    this.simulateAssistantResponse(text);
  }

  // Simulate a delayed assistant response (mock)
  private simulateAssistantResponse(userText: string) {
    this.isTyping = true;
    this.isGenerating = true;
    const delay = Math.min(1500 + userText.length * 60, 5000);
    setTimeout(() => {
      const reply = this.generateMockReply(userText);
      this.messages.push({
        role: 'assistant',
        content: reply,
        time: new Date().toLocaleTimeString(),
      });
      this.isTyping = false;
      this.isGenerating = false;
    }, delay);
  }

  // Simple canned reply generator for demo purposes
  private generateMockReply(prompt: string) {
    return `Resposta mock para: "${prompt}"\n\n(Isto é uma resposta simulada para permitir execução local do app.)`;
  }

  // Clear conversation
  clearConversation() {
    this.messages = [];
    this.isTyping = false;
    this.isGenerating = false;
  }

  // Regenerate reply based on the last user message
  regenerateReply() {
    // find last user message from the end
    for (let i = this.messages.length - 1; i >= 0; i--) {
      if (this.messages[i].role === 'user') {
        this.simulateAssistantResponse(this.messages[i].content);
        return;
      }
    }
  }

  // Placeholder for opening settings
  openSettings() {
    // noop for mock; you can open a modal or route here
    console.log('openSettings() called (mock)');
  }

  // Copy message text to clipboard (best-effort)
  copyMessage(text: string) {
    if (!text) return;
    const nav = navigator as any;
    if (nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      nav.clipboard.writeText(text).catch(() => {
        // ignore clipboard errors in mock
      });
    } else {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      document.body.removeChild(ta);
    }
  }

  // Edit a user message: put it back into the composer and remove the old one
  editMessage(index: number) {
    const msg = this.messages[index];
    if (!msg || msg.role !== 'user') return;
    this.newMessage = msg.content;
    this.messages.splice(index, 1);
  }

  // Stop any ongoing generation (mock)
  stopGeneration() {
    this.isGenerating = false;
    this.isTyping = false;
    // In a real implementation you would cancel network requests/streams here
  }
}
