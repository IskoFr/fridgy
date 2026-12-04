import { View, Text, StyleSheet, StatusBar, Image, ImageBackground, Pressable, Platform } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFonts,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
} from '@expo-google-fonts/manrope';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

export default function ScanScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();

  const [photoUri, setPhotoUri] = useState<string>();
  const [isPicking, setIsPicking] = useState(false);
  const [pickerError, setPickerError] = useState<string>();
  const pickerBusy = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    if (Platform.OS === 'android') {
      // Android can destroy the activity while the system picker is open.
      ImagePicker.getPendingResultAsync()
        .then((result) => {
          if (!mounted.current || !result || ('canceled' in result && result.canceled)) return;
          if ('code' in result || !result.assets[0]?.uri) {
            setPickerError('Не удалось восстановить фото. Выберите его еще раз.');
            return;
          }
          setPhotoUri(result.assets[0].uri);
        })
        .catch(() => {
          if (mounted.current) setPickerError('Не удалось восстановить фото. Выберите его еще раз.');
        });
    }
    return () => { mounted.current = false; };
  }, []);

  const pickPhoto = async () => {
    if (pickerBusy.current) return;
    // Some browsers never resolve the promise on cancel. Keep the web button usable.
    const native = Platform.OS !== 'web';
    pickerBusy.current = native;
    setIsPicking(native);
    setPickerError(undefined);
    try {
      // The system photo picker does not need access to the entire media library.
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (!mounted.current || result.canceled) return;
      const uri = result.assets[0]?.uri;
      if (!uri) throw new Error('No image returned');
      setPhotoUri(uri);
    } catch {
      if (mounted.current) setPickerError('Не удалось выбрать фото. Попробуйте еще раз.');
    } finally {
      pickerBusy.current = false;
      if (mounted.current) setIsPicking(false);
    }
  };

  let [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.screen }]}>
      <StatusBar
        hidden={false}
        barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
      />
      <View style={styles.container}>
        <View style={styles.header}>
          <Image style={styles.logo} source={require('@/assets/img/logo.png')} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Фонарик"
            style={({ pressed }) => [
              styles.flashlight,
              { backgroundColor: theme.iconButton, borderColor: theme.iconButtonBorder },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="flashlight-outline" size={21} color={theme.icon} />
          </Pressable>
        </View>

        <View style={[styles.hint, { backgroundColor: theme.accentSurface }]}>
          <View style={styles.hintLabelRow}>
            <Ionicons name="sparkles-outline" size={16} color={theme.accent} />
            <Text style={[styles.hintLabel, { color: theme.accent }]}>AI-подсказка</Text>
          </View>
          <Text style={[styles.hintText, { color: theme.textPrimary }]}>
            Сфотографируй полки целиком — так Fridgy точнее распознает продукты
          </Text>
        </View>

        <ImageBackground
          style={styles.viewfinder}
          source={photoUri ? { uri: photoUri } : require('@/assets/img/camera-bg.jpg')}
          resizeMode={photoUri ? 'contain' : 'cover'}
        >
          <LinearGradient
            style={StyleSheet.absoluteFill}
            colors={['rgba(11, 37, 53, 0)', 'rgba(11, 37, 53, 0)', 'rgba(11, 37, 53, 0.65)']}
            locations={[0, 0.6, 1]}
          />
          <View style={styles.instruction}>
            <Text style={styles.instructionText}>
              {photoUri ? 'Фото выбрано' : 'Поместите продукты в кадр'}
            </Text>
          </View>
        </ImageBackground>

        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.action,
              { backgroundColor: theme.accent },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="scan-outline" size={21} color="#FFFFFF" />
            <Text style={styles.scanLabel}>Сканировать продукты</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isPicking, busy: isPicking }}
            onPress={pickPhoto}
            disabled={isPicking}
            style={({ pressed }) => [
              styles.action,
              styles.upload,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
              (pressed || isPicking) && styles.pressed,
            ]}
          >
            <Image
              style={styles.thumbnail}
              source={photoUri ? { uri: photoUri } : require('@/assets/img/camera-bg.jpg')}
            />
            <Text style={[styles.uploadLabel, { color: theme.textPrimary }]}>
              {isPicking ? 'Открываем галерею...' : photoUri ? 'Выбрать другое фото' : 'Загрузить из галереи'}
            </Text>
          </Pressable>
          {pickerError ? (
            <Text accessibilityRole="alert" style={[styles.pickerError, { color: theme.textPrimary }]}>
              {pickerError}
            </Text>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    // Keeps the actions above the floating tab bar (66 tall, 12 from the bottom)
    paddingBottom: 96,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  logo: {
    width: 65,
    height: 52,
  },
  flashlight: {
    width: 38,
    height: 38,
    borderRadius: 100,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    marginTop: 36,
    padding: 18,
    gap: 9,
    borderRadius: 22,
  },
  hintLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hintLabel: {
    fontFamily: 'Manrope_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
  },
  hintText: {
    fontFamily: 'Manrope_600SemiBold',
    fontSize: 15,
    lineHeight: 21,
  },
  viewfinder: {
    marginTop: 23,
    flex: 1,
    minHeight: 180,
    maxHeight: 330,
    borderRadius: 26,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  instruction: {
    marginBottom: 20,
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 100,
    backgroundColor: 'rgba(18, 42, 60, 0.6)',
  },
  instructionText: {
    fontFamily: 'Manrope_500Medium',
    fontSize: 13,
    lineHeight: 18,
    color: '#FFFFFF',
  },
  actions: {
    marginTop: 27,
    gap: 12,
  },
  action: {
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  upload: {
    borderWidth: 1,
    gap: 11,
  },
  thumbnail: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  scanLabel: {
    fontFamily: 'Manrope_600SemiBold',
    fontSize: 15,
    lineHeight: 20,
    color: '#FFFFFF',
  },
  uploadLabel: {
    fontFamily: 'Manrope_500Medium',
    fontSize: 15,
    lineHeight: 20,
  },
  pickerError: {
    fontFamily: 'Manrope_500Medium',
    fontSize: 13,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
