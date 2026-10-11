export type Drawing = {
    type: string
    coordinates: Coordinates[]
    payload: string
}

export type Coordinates = {
    x: number
    y: number
}
