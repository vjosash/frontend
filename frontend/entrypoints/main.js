import {createApp, defineAsyncComponent} from 'vue'
import { createPinia } from 'pinia'
import makeDyRequest from '@/utils/dyClient.js'
import { cookieManager } from '@/utils/cookies.js'
import { getSectionSettings } from '@/../scripts/general/shopify/helpers.js'

// Create a mapping of component paths to their imports
const componentMap = {
    '/sections/CollectionFlavorsV2.vue': () => import('~/sections/CollectionFlavorsV2.vue'),
    '/sections/CompareTableMachine.vue': () => import('~/sections/CompareTableMachine.vue'),
    '/sections/MachinePDPNew.vue': () => import('~/sections/MachinePDPNew.vue'),
}

const getDyContent = async (dyOptions) => {
    try {
        dyOptions.dyid = cookieManager.getCookie('_dyid') ?? cookieManager.getCookie('_dyid_server') ?? '';
        dyOptions.dySession = cookieManager.getCookie('_dyjsession') ?? '';
        const response = await makeDyRequest(dyOptions)
        const dyResponse = await response.json()
        const cookiesToBeSet = dyResponse.cookies
        if(cookiesToBeSet !== undefined) {
            cookiesToBeSet.forEach(cookie => {
                cookieManager.setCookie(cookie.name, cookie.value, cookie.maxAge)
            })
        }

        return dyResponse.choices ? dyResponse.choices[0]?.variations[0]?.payload?.data : undefined
    } catch (error) {
        console.error('Error fetching dy content:', error);
        return undefined;
    }
};

window.globalPinia = createPinia()
window.loadVue3App = async (elementId, sectionId, settings = {
    componentPath: null,
    dyCampaignName: null,
    locale: "en",
}) => {
    const dyOptions = {
        dyCampaignName: settings.dyCampaignName,
        locale: settings.locale,
        source: 'CATEGORY',
    }
    const dyData = await getDyContent(dyOptions)
    
    if (dyData !== undefined) {
        try {
            // Get the import function from the component map
            const importComponent = componentMap[settings.componentPath]
            if (!importComponent) {
                throw new Error(`Component not found for path: ${settings.componentPath}`)
            }
            const sectionSettings = getSectionSettings(sectionId)

            const MountComponent = defineAsyncComponent(importComponent)
            const app = createApp(MountComponent, { sectionId, dyData, sectionSettings })
            app.use(globalPinia)
            app.mount(elementId)
        } catch (error) {
            console.error('Error loading component:', error)
            const spinner = document.getElementById('loading-spinner');
            window.collectionLoadObserver.observe(spinner);
        }
    } else {
        const spinner = document.getElementById('loading-spinner');
        window.collectionLoadObserver.observe(spinner);
    }
}
/**
 * 
 * @param elementId => html id to reference the target. Example: "#AjaxinateContainer"
 * @param sectionId
 * @param settings => Object that contains componentPath to import it. It can also be extended to have more attributes.
 * @returns {Promise<void>}
 */
window.mountVue3App = async function (elementId, sectionId, settings = {
    componentPath: null
}) {
    try {
        // Get the import function from the component map
        const importComponent = componentMap[settings.componentPath]
        if (!importComponent) {
            throw new Error(`Component not found for path: ${settings.componentPath}`)
        }
        const MountComponent = defineAsyncComponent(importComponent)
        const app = createApp(MountComponent, { sectionId, settings })
        app.use(globalPinia)
        app.mount(elementId)
    } catch (e) {
        console.error('Error loading component:', error)
    }
}