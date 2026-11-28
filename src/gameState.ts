import { Client, User } from "discord.js";

export class GameState {
  private secretNumber: number;
  private readonly min: number;
  private readonly max: number;
  private readonly ownerId: string;
  private readonly label: string;

  constructor(min: number, max: number, ownerId: string, label: string) {
    this.min = min;
    this.max = max;
    this.ownerId = ownerId;
    this.label = label;
    this.secretNumber = this.generateNumber();
  }

  private generateNumber(): number {
    return Math.floor(Math.random() * (this.max - this.min + 1)) + this.min;
  }

  public getSecretNumber(): number {
    return this.secretNumber;
  }

  public isCorrect(guess: number): boolean {
    return guess === this.secretNumber;
  }

  public async rollNewNumber(client: Client): Promise<void> {
    this.secretNumber = this.generateNumber();
    await this.notifyOwner(client);
  }

  public async notifyOwner(client: Client): Promise<void> {
    try {
      const owner: User = await client.users.fetch(this.ownerId);
      await owner.send(
        `🔢 [${this.label}] New secret number generated: **${this.secretNumber}** (range ${this.min}-${this.max})`
      );
    } catch (err) {
      console.error(
        `Failed to DM the owner with the secret number for ${this.label}:`,
        err
      );
    }
  }
}
