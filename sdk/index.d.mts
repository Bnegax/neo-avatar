export interface ChatFace {
  /** Embedded PNG, JPEG or WebP data URL. Replaces the bot with a circular portrait. */
  photo?: string;
  shape?: string;
  color?: string;
  darkColor?: string;
  ink?: string;
}
export interface TurnOptions {
  turnSpeed?: "slow" | "normal" | "fast" | "faster";
  turnDirection?: "auto" | "left" | "right";
}
export interface ChatAvatar extends ChatFace, TurnOptions {
  state?: "idle" | "thinking" | "working" | "typing";
  motion?: "auto" | "never";
}
export const chatShapes: readonly string[];
export function chatAvatar(options?: ChatAvatar | string): string;
export function chatGroup(members: readonly (ChatFace | string)[], layout?: "square" | "pill"): string;
export function watchChatMotion(refresh: () => void): () => void;
export interface ChatActivity extends ChatAvatar {
  shimmer?: boolean;
  size?: number;
  state: NonNullable<ChatAvatar["state"]>;
  text?: string;
  texts?: Partial<Record<"thinking" | "working" | "typing", string>>;
}
export function mountChatActivity(line: HTMLElement): {
  update(options?: ChatActivity): void;
  previewMotion(enabled: boolean): void;
  destroy(): void;
};
export interface Character extends ChatFace {
  name: string;
  design?: Record<string,string>;
}
export interface Chat extends TurnOptions {
  shimmer?: boolean;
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
export function mountChatHeader(header:HTMLElement,input: string | Character | Chat): {
  update(input: string | Character | Chat): void;
  destroy(): void;
};
export function mountChat(targets:{header?:HTMLElement; activity:HTMLElement},input: string | Character | Chat): {
  update(input: string | Character | Chat): void;
  previewMotion(enabled: boolean): void;
  play(steps?: Chat["sequence"]): Promise<boolean>;
  stop(): void;
  destroy(): void;
};
export interface ChatStep extends TurnOptions {
  state: NonNullable<ChatAvatar["state"]>;
  text?: string;
  active?: number;
  duration?: number;
}
type Action = "greet"|"think"|"speak"|"celebrate"|"rest"|"saludar"|"pensar"|"hablar"|"celebrar"|"reposo";
export type AvatarStep = Action | ({duration?:number} & ({action:Action} | {action:"move"|"expression"|"mover"|"expresion";value:string}));
export interface AvatarPlayer {
  greet():void; think():void; speak():void; celebrate():void; rest():void;
  move(value:string):void; expression(value:string):void;
  previewExpression?(value:string):void;
}
interface LegacyPlayer {
  saludar():void; pensar():void; hablar():void; celebrar():void; reposo():void;
  mover(value:string):void; expresion(value:string):void;
  previsualizarExpresion?(value:string):void;
}
export function playSequence(avatar: AvatarPlayer | LegacyPlayer,steps: AvatarStep[]):Promise<boolean>;
export function stopSequence(avatar: AvatarPlayer | LegacyPlayer):void;
export function mountInput(container:HTMLElement,options:{member:Character;placeholder?:string;onSend:(text:string)=>void}):{
  update(member:Character):void;
  destroy():void;
};
