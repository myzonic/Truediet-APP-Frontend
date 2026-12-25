import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WelcomeScreenSvg from '../../assets/welcome-screen-1.svg';

// The attached Figma export uses a fixed 412x915 artboard. Scale that exact
// structure to fit any phone while keeping the button hit areas in sync.
const DESIGN_WIDTH = 412;
const DESIGN_HEIGHT = 915;

const PRIMARY_X = 24;
const PRIMARY_Y = 604.438;
const PRIMARY_WIDTH = 364;
const PRIMARY_HEIGHT = 56;

const SECONDARY_X = 24;
const SECONDARY_Y = 684;
const SECONDARY_WIDTH = 364;
const SECONDARY_HEIGHT = 207;

export default function WelcomeScreen({ navigation }: { navigation: any }) {
  const [stage, setStage] = useState({ width: 0, height: 0 });

  const scale = Math.max(
    0.1,
    Math.min(stage.width / DESIGN_WIDTH || 0, stage.height / DESIGN_HEIGHT || 0)
  );
  const renderedWidth = DESIGN_WIDTH * scale;
  const renderedHeight = DESIGN_HEIGHT * scale;
  const hasStage = stage.width > 0 && stage.height > 0;
  const px = (value: number) => value * scale;

  const goToGoal = () => navigation.navigate('Goal');
  const goToSignIn = () => navigation.navigate('AccountSetup', { mode: 'signin' });

  return (
    <SafeAreaView style={s.safe} edges={['top', 'right', 'bottom', 'left']}>
      <View
        style={s.stage}
        testID="welcome-layout-stage"
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setStage((prev) =>
            Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
              ? prev
              : { width, height }
          );
        }}
      >
        {hasStage ? (
          <View style={[s.design, { width: renderedWidth, height: renderedHeight }]}>
            <WelcomeScreenSvg
              width={renderedWidth}
              height={renderedHeight}
              preserveAspectRatio="xMidYMid meet"
              style={s.svg}
            />

            <View
              pointerEvents="none"
              style={[
                s.logoBackdrop,
                {
                  left: px(156.955),
                  top: px(167.688),
                  width: px(98.09),
                  height: px(66),
                },
              ]}
            />
            <Image
              source={require('../../assets/welcome-screen-logo.png')}
              testID="welcome-brand-logo"
              resizeMode="contain"
              accessible={false}
              style={[
                s.logo,
                {
                  left: px(157.955),
                  top: px(168.688),
                  width: px(96.09),
                  height: px(64),
                },
              ]}
            />

            <Pressable
              onPress={goToGoal}
              accessibilityRole="button"
              accessibilityLabel="Get Started"
              accessibilityHint="Continue to the next onboarding screen"
              testID="welcome-get-started"
              hitSlop={8}
              style={({ pressed }) => [
                s.action,
                {
                  left: px(PRIMARY_X),
                  top: px(PRIMARY_Y),
                  width: px(PRIMARY_WIDTH),
                  height: px(PRIMARY_HEIGHT),
                },
                pressed && s.pressed,
              ]}
            />

            <Pressable
              onPress={goToSignIn}
              accessibilityRole="button"
              accessibilityLabel="I Already Have an Account"
              accessibilityHint="Open sign in"
              testID="welcome-already-have-account"
              hitSlop={8}
              style={({ pressed }) => [
                s.action,
                {
                  left: px(SECONDARY_X),
                  top: px(SECONDARY_Y),
                  width: px(SECONDARY_WIDTH),
                  height: px(SECONDARY_HEIGHT),
                },
                pressed && s.pressed,
              ]}
            />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  design: { position: 'relative', overflow: 'hidden', backgroundColor: '#fff' },
  svg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  logoBackdrop: { position: 'absolute', backgroundColor: '#fff' },
  logo: { position: 'absolute' },
  action: { position: 'absolute', backgroundColor: 'transparent' },
  pressed: { opacity: 0.82 },
});
