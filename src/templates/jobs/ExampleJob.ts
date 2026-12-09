export class CreateExampleJob {
  public execute(): string {
    return `export class Example {
  public static get key(): Capitalize<string> {
    return 'Example';
  }

  public handle({ data }: { data: { message: string } }): void {
    console.log('I have a message for you: %s', data.message);
  }
}
`;
  }
}
