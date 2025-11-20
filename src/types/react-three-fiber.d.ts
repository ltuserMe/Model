/// <reference types="react" />
/// <reference types="react/experimental" />

declare module '@react-three/fiber' {
  import { ThreeElements } from '@react-three/fiber'
  
  export * from '@react-three/fiber'
  
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}












