export interface SettingsState {
    myMessageColor: string;
    otherMessageColor: string;
    myMessageTextColor: string;
    otherMessageTextColor: string;
    fontSize: number;
    bullishBarColor: string;
    bearishBarColor: string;
}

export type ColorPickerType = 
    | 'myMessage' 
    | 'otherMessage' 
    | 'myText' 
    | 'otherText' 
    | 'bullish' 
    | 'bearish';

export interface ColorPickerState {
    type: ColorPickerType | null;
    palette: string[];
}
