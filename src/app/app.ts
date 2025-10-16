import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { lastValueFrom } from 'rxjs';
import { marked } from 'marked'; // Importa a biblioteca marked

// Interface para definir a estrutura de uma mensagem
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string; // Sempre armazena o texto original (seja plain text ou markdown)
  htmlContent?: SafeHtml; // Armazena o HTML seguro para renderização (apenas para o assistente)
  time?: string;
}

@Component({
  selector: 'app-root',
  imports: [FormsModule, CommonModule, HttpClientModule],
  standalone: true,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  // Injeta o DomSanitizer para renderizar HTML de forma segura
  private readonly sanitizer = inject(DomSanitizer);
  private readonly apiUrl = 'https://ensina-api.onrender.com';

  private abortController: AbortController | null = null;

  messages: ChatMessage[] = [];
  newMessage = '';
  isTyping = false;
  isGenerating = false;

  ngOnInit() {
    this.resetChatOnServer();
  }

  ngOnDestroy() {
    this.stopGeneration();
  }

  private async resetChatOnServer() {
    try {
      await lastValueFrom(this.http.get<{ status: string }>(`${this.apiUrl}/api/reset`));
      console.log('Chat resetado no backend.');
    } catch (error) {
      console.error('Falha ao resetar o chat no backend:', error);
    }
  }

  sendMessage() {
    const text = (this.newMessage || '').trim();
    if (!text || this.isGenerating) return;

    this.messages.push({
      role: 'user',
      content: text,
      time: new Date().toLocaleTimeString(),
    });
    this.newMessage = '';

    this.streamAssistantResponse(text);
  }

  private async streamAssistantResponse(userText: string) {
    this.isTyping = true;
    this.isGenerating = true;

    if (this.abortController) {
      this.abortController.abort();
    }
    this.abortController = new AbortController();

    // Cria a mensagem do assistente que será atualizada em tempo real
    const assistantMessage: ChatMessage = {
      role: 'assistant',
      content: '', // O conteúdo em markdown será construído aqui
      htmlContent: '', // O HTML correspondente será atualizado aqui
      time: new Date().toLocaleTimeString(),
    };
    this.messages.push(assistantMessage);

    try {
      const response = await fetch(`${this.apiUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText }),
        signal: this.abortController.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Erro na requisição: ${response.statusText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let streamDone = false;

      while (!streamDone) {
        const { value, done } = await reader.read();
        if (done) {
          streamDone = true;
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const events = chunk.split('\n\n').filter(Boolean);

        for (const event of events) {
          if (event.startsWith('event: message')) {
            const dataLine = event.split('\n').find((line) => line.startsWith('data:'));
            if (dataLine) {
              const payload = JSON.parse(dataLine.substring(5));
              // 1. Adiciona o novo texto (markdown) ao conteúdo da mensagem
              assistantMessage.content += payload.text;

              // 2. Converte todo o markdown acumulado para HTML
              const rawHtml = marked.parse(assistantMessage.content);

              // 3. Sanitiza e atualiza a propriedade htmlContent para renderização segura
              assistantMessage.htmlContent = this.sanitizer.bypassSecurityTrustHtml(
                rawHtml as string,
              );
            }
          } else if (event.startsWith('event: done')) {
            streamDone = true;
            break;
          }
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        assistantMessage.content += '\n\n(Geração interrompida)';
        console.log('Stream foi cancelado pelo usuário.');
      } else {
        assistantMessage.content += '\n\n(Ocorreu um erro ao obter a resposta)';
        console.error('Erro durante o streaming da resposta:', error);
      }
      // Atualiza o HTML uma última vez para exibir a mensagem de erro/interrupção
      assistantMessage.htmlContent = this.sanitizer.bypassSecurityTrustHtml(
        marked.parse(assistantMessage.content) as string,
      );
    } finally {
      this.isTyping = false;
      this.isGenerating = false;
      this.abortController = null;
    }
  }

  clearConversation() {
    this.messages = [];
    this.stopGeneration();
    this.resetChatOnServer();
  }

  regenerateReply() {
    if (this.isGenerating) return;

    for (let i = this.messages.length - 1; i >= 0; i--) {
      if (this.messages[i].role === 'user') {
        this.streamAssistantResponse(this.messages[i].content);
        return;
      }
    }
  }

  stopGeneration() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
      this.isGenerating = false;
      this.isTyping = false;
    }
  }

  copyMessage(text: string) {
    if (!text) return;
    navigator.clipboard.writeText(text).catch((err) => {
      console.error('Falha ao copiar texto:', err);
    });
  }

  editMessage(index: number) {
    const msg = this.messages[index];
    if (!msg || msg.role !== 'user' || this.isGenerating) return;

    this.newMessage = msg.content;
    this.messages.splice(index, 1);
  }
}
