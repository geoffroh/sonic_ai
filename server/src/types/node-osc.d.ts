declare module 'node-osc' {
  export class Client {
    constructor(host: string, port: number);
    send(address: string, ...args: (string | number | ((err: Error | null) => void))[]): void;
    close(): void;
  }

  export class Server {
    constructor(port: number, host?: string);
    on(event: 'message' | 'bundle', callback: (...args: unknown[]) => void): void;
    close(): void;
  }
}
