// Profile controls shared by account creation and the Profile screen.
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { avatarTint, color, radius, size, space, type AvatarTint } from '../theme'
import { Avatar, Button, LinkButton, Text } from '../components'
import { getPhoto } from '../photo'
import { notify } from './shared'

const TINTS = Object.keys(avatarTint) as AvatarTint[]

/** Large avatar with photo buttons. Without a photo, the player picks a colour for their initials. */
export function AvatarEditor({ name, photo, tint = 'forest', onPhoto, onTint }: {
  name: string; photo?: string; tint?: AvatarTint; onPhoto: (uri: string | undefined) => void; onTint: (t: AvatarTint) => void
}) {
  const [busy, setBusy] = useState(false)
  const pick = async (from: 'camera' | 'library') => {
    setBusy(true)
    try {
      const r = await getPhoto(from)
      if (r === 'denied') notify('Camera access is off', 'Turn it on for BirdieUp in your phone settings, or choose a photo instead.')
      else if (r !== 'cancelled') onPhoto(r.uri)
    } catch {
      notify("That photo didn't work", 'Try a different one.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <View style={{ alignItems: 'center', gap: space.lg }}>
      <Avatar name={name} photo={photo} tint={tint} size="lg" />
      <View style={{ flexDirection: 'row', alignSelf: 'stretch', gap: space.sm }}>
        <Button variant="secondary" label="Choose photo" disabled={busy} onPress={() => pick('library')} style={{ flex: 1 }} />
        <Button variant="secondary" label="Take photo" disabled={busy} onPress={() => pick('camera')} style={{ flex: 1 }} />
      </View>
      {photo
        ? <LinkButton label="Remove photo" tone="text" onPress={() => onPhoto(undefined)} />
        : (
          <View style={{ alignItems: 'center', gap: space.sm }}>
            <Text variant="caption" color="textSecondary">Or pick a colour for your initials</Text>
            <View accessibilityRole="radiogroup" style={{ flexDirection: 'row' }}>
              {TINTS.map(t => (
                <Pressable key={t} accessibilityRole="radio" accessibilityLabel={t} accessibilityState={{ checked: t === tint }} onPress={() => onTint(t)} style={s.swatchHit}>
                  <View style={[s.ring, t === tint && { borderColor: color.primary }]}>
                    <View style={[s.swatch, { backgroundColor: avatarTint[t] }]} />
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        )}
    </View>
  )
}

const s = StyleSheet.create({
  swatchHit: { width: size.choiceTile, height: size.choiceTile, alignItems: 'center', justifyContent: 'center' },
  ring: { padding: 3, borderRadius: radius.pill, borderWidth: 2, borderColor: 'transparent' },
  swatch: { width: size.icon.md, height: size.icon.md, borderRadius: radius.pill },
})
