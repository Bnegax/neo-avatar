export interface ChatFace {
  shape?: string;
  color?: string;
  ink?: string;
}
export interface ChatAvatar extends ChatFace {
  state?: "idle" | "thinking" | "working" | "typing";
  motion?: "auto" | "never";
}
export const chatShapes: readonly string[];
export function chatAvatar(options?: ChatAvatar | string): string;
export function chatGroup(members: readonly (ChatFace | string)[]): string;
export function watchChatMotion(refresh: () => void): () => void;
export interface ChatActivity extends ChatAvatar {
  size?: number;
  state: NonNullable<ChatAvatar["state"]>;
  text?: string;
  texts?: Partial<Record<"thinking" | "working" | "typing", string>>;
}
export function mountChatActivity(line: HTMLElement): {
  update(options?: ChatActivity): void;
  destroy(): void;
};
export interface Character extends ChatFace {
  name: string;
  design?: Record<string,string>;
}
export interface Chat {
  sequence?: (ChatStep | ChatStep["state"])[];
  version?: 1;
  title?: string;
  layout?: "pill" | "square" | "row";
  active?: number;
  state?: ChatAvatar["state"];
  size?: number;
  motion?: ChatAvatar["motion"];
  texts?: ChatActivity["texts"];
  members: Character[];
}
export function createCharacter(input: string | Character): Character & {shape:string; color:string};
export function avatarConfig(input: string | Character): string;
export function parseChat(input: string | Character | Chat): Required<Chat>;
export function mountChat(targets:{header:HTMLElement; activity:HTMLElement},input: string | Character | Chat): {
  update(input: string | Character | Chat): void;
  play(steps?: Chat["sequence"]): Promise<boolean>;
  stop(): void;
  destroy(): void;
};
export interface ChatStep {
  state: NonNullable<ChatAvatar["state"]>;
  text?: string;
  active?: number;
  duration?: number;
}
type Action = "saludar"|"pensar"|"hablar"|"celebrar"|"reposo";
export type AvatarStep = Action | ({duration?:number} & ({action:Action} | {action:"mover"|"expresion";value:string}));
export interface AvatarPlayer {
  saludar():void; pensar():void; hablar():void; celebrar():void; reposo():void;
  mover(value:string):void; expresion(value:string):void;
}
export function playSequence(avatar: AvatarPlayer,steps: AvatarStep[]):Promise<boolean>;
export function stopSequence(avatar: AvatarPlayer):void;
export function mountInput(container:HTMLElement,options:{member:Character;placeholder?:string;onSend:(text:string)=>void}):{
  update(member:Character):void;
  destroy():void;
};
