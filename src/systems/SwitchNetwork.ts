/**
 * Pure switch/gate channel state machine (Phaser-free for unit testing).
 */
export class SwitchNetwork {
  private channels = new Map<string, boolean>();

  isActive(channel: string): boolean {
    return this.channels.get(channel) ?? false;
  }

  activate(channel: string): boolean {
    if (this.isActive(channel)) return false;
    this.channels.set(channel, true);
    return true;
  }

  toggle(channel: string): boolean {
    const next = !this.isActive(channel);
    this.channels.set(channel, next);
    return next;
  }

  reset(): void {
    this.channels.clear();
  }

  activeChannels(): string[] {
    return [...this.channels.entries()].filter(([, on]) => on).map(([ch]) => ch);
  }
}
