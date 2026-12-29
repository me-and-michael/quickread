import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import Flasher from '../Flasher.vue'

const mountOptions = {
  global: {
    stubs: {
      'fa-icon': true,
    },
  },
}

describe('Flasher', () => {
  it('does not throw before any text has loaded', () => {
    const wrapper = mount(Flasher, {
      ...mountOptions,
      props: { text: '' },
    })

    expect(wrapper.text()).not.toContain('Invalid word index')
  })

  it('shows words from the text supplied by the Flasher page', async () => {
    const wrapper = mount(Flasher, {
      ...mountOptions,
      props: { text: 'first word' },
    })

    expect(wrapper.text().replace(/\s/g, '')).toContain('first')

    await wrapper.setProps({ text: 'replacement text' })

    expect(wrapper.text().replace(/\s/g, '')).toContain('replacement')
  })
})
