export type Channel = {
  id: string;
  name: string;
  type: number;
  typeName: 'text' | 'voice' | 'other';
  parentId: string | null;
};